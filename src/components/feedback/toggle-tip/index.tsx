import { Teleport, cloneVNode, computed, defineComponent, mergeProps, ref, useId, watch } from "vue";
import type { SlotsType, StyleValue } from "vue";
import type IProps from "./IProps";
import type { IToggleTipSlots } from "./IProps";
import "../../../assets/css/components/feedback/toggle-tip/styles.css";
import { getArrowOffset, getSettings } from "./helpers";
import { calculateTooltipPosition } from "../tooltip/position";
import type { TooltipDirection } from "../tooltip/position";
import Button from "../../form/button";
import { Icon } from "../../icons";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IToggleTipLocale from "../../../libs/core/application/locales/toggle-tip/IToggleTipLocale";
import ToggleTipTR from "../../../libs/core/application/locales/toggle-tip/tr";
import ToggleTipEN from "../../../libs/core/application/locales/toggle-tip/en";

const EXIT_MS = 180;

/** Escape'i kendi yöneten katmanlar. */
const OVERLAYS =
  ".har-toggle-tip.is-entered, .har-popover.is-entered, .har-select-options, .har-date-calendar, .har-modal-wrapper.opened, .har-drawer-wrapper.opened";

// Katmanlar body'nin sonuna eklendiği için DOM'da panelden sonra gelen, panelin üstünde açılmıştır
const getOverlaysAbove = (panel: HTMLElement) =>
  [...document.querySelectorAll(OVERLAYS)].filter(
    (node) => panel.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

const stopPropagation = (event: Event) => event.stopPropagation();

const ToggleTip = defineComponent(
  (props: IProps, { attrs, emit, slots }) => {
    // refs
    const _wrapper = ref<HTMLSpanElement | null>(null);
    const _trigger = ref<HTMLSpanElement | null>(null);
    const _panel = ref<HTMLDivElement | null>(null);
    let _positionFrame = 0;

    // states
    const uncontrolled = ref(props.defaultOpen ?? false);
    const resolvedDirection = ref<TooltipDirection>(props.config?.direction ?? "top");

    // variables
    const isOpen = computed(() => props.open ?? uncontrolled.value);
    const settings = computed(() => getSettings(props.config));

    // hooks
    const id = useId();
    const { t } = useTranslation<IToggleTipLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: ToggleTipTR,
      en: ToggleTipEN,
    });
    const { mounted, active, entered, visible } = usePresence(isOpen, {
      exitMs: EXIT_MS,
      onEntered: () => {
        if (!settings.value.autoFocus) return;
        (OVERLAY.GetFocusable(_panel.value)[0] ?? _panel.value)?.focus({ preventScroll: true });
      },
    });

    // variables -> Ids
    const panelId = `${id}-panel`;
    const contentId = `${id}-content`;

    // methods
    const changeOpen = (next: boolean) => {
      if (props.open === undefined) uncontrolled.value = next;
      emit("update:open", next);
    };

    const focusTrigger = () => OVERLAY.GetFocusable(_trigger.value)[0]?.focus({ preventScroll: true });

    const updatePosition = () => {
      const trigger = _trigger.value;
      const panel = _panel.value;
      if (!trigger || !panel) return;

      const triggerRect = trigger.getBoundingClientRect();
      const { width, height } = panel.getBoundingClientRect();
      const next = calculateTooltipPosition({
        triggerRect,
        tooltipRect: { width, height },
        direction: settings.value.direction,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        offset: settings.value.gap,
      });
      const arrowOffset = getArrowOffset({
        triggerRect,
        panelRect: { top: next.top, left: next.left, width, height },
        direction: next.direction,
      });

      panel.style.top = `${next.top}px`;
      panel.style.left = `${next.left}px`;
      panel.style.setProperty("--_toggle-tip-arrow", `${arrowOffset}px`);
      resolvedDirection.value = next.direction;
    };

    const schedulePosition = () => {
      if (_positionFrame) return;
      _positionFrame = window.requestAnimationFrame(() => {
        _positionFrame = 0;
        updatePosition();
      });
    };

    const handleTriggerClick = (event: MouseEvent) => {
      // Disabled butona tıklama, tarayıcıya göre sarmalayıcıya ulaşabilir
      if (event.defaultPrevented || _trigger.value?.firstElementChild?.matches(":disabled")) return;
      changeOpen(!isOpen.value);
    };

    const handleTriggerKeyDown = (event: KeyboardEvent) => {
      if (!isOpen.value || event.key !== "Tab" || event.shiftKey) return;

      // Panel body'nin sonunda durur; Tab sırasında tetikleyiciden hemen sonra gelmesi sağlanır
      const first = OVERLAY.GetFocusable(_panel.value)[0];
      if (!first) return;
      event.preventDefault();
      first.focus();
    };

    const handlePanelKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== "Tab") return;

      const nodes = OVERLAY.GetFocusable(_panel.value);
      const focused = document.activeElement;

      if (event.shiftKey) {
        if (focused !== _panel.value && focused !== nodes[0]) return;
        event.preventDefault();
        focusTrigger();
        return;
      }

      // Focus tetikleyiciye alınır, tarayıcı oradan sayfadaki bir sonraki öğeye geçer
      if (nodes.length === 0 || focused === nodes[nodes.length - 1]) focusTrigger();
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !_panel.value || getOverlaysAbove(_panel.value).length > 0) return;
      event.preventDefault();
      event.stopPropagation();
      changeOpen(false);
    };

    // Panelin içinden açılan katmanlar DOM'da panelin dışında durur; panelin üstünde oldukları için içerisi sayılır
    const handleOutside = (event: Event) => {
      const target = event.target as Node | null;
      const panel = _panel.value;
      if (!target || !panel) return;
      if ([_wrapper.value, panel, ...getOverlaysAbove(panel)].some((node) => node?.contains(target))) return;
      changeOpen(false);
    };

    // effects
    // Panel ölçülüp yerleştirildikten sonra görünür olur; açıkken içerik ya da sayfa değiştikçe konumu güncelle
    watch(
      [active, () => settings.value.direction, () => settings.value.gap],
      ([isActive], _previous, onCleanup) => {
        if (!isActive) return;

        updatePosition();

        const observer = new ResizeObserver(schedulePosition);
        if (_panel.value) observer.observe(_panel.value);
        if (_trigger.value) observer.observe(_trigger.value);
        window.addEventListener("resize", schedulePosition);
        window.addEventListener("scroll", schedulePosition, { capture: true, passive: true });

        onCleanup(() => {
          observer.disconnect();
          window.removeEventListener("resize", schedulePosition);
          window.removeEventListener("scroll", schedulePosition, true);
          window.cancelAnimationFrame(_positionFrame);
          _positionFrame = 0;
        });
      },
      { flush: "post" },
    );

    // Kapanınca, kullanıcı başka bir öğeye geçmediyse focus'u tetikleyiciye geri ver
    watch(active, (isActive, _previous, onCleanup) => {
      if (!isActive) return;

      onCleanup(() => {
        const focused = document.activeElement;
        if (!settings.value.restoreFocus || (focused !== document.body && !_panel.value?.contains(focused))) return;
        focusTrigger();
      });
    });

    // Escape capture aşamasında yakalanır ki arkadaki Modal ya da Drawer da kapanmasın
    watch([active, () => settings.value.closeOnEscape], ([isActive, closeOnEscape], _previous, onCleanup) => {
      if (!isActive || !closeOnEscape) return;

      window.addEventListener("keydown", handleEscape, true);
      onCleanup(() => window.removeEventListener("keydown", handleEscape, true));
    });

    watch([active, () => settings.value.closeOnOutside], ([isActive, closeOnOutside], _previous, onCleanup) => {
      if (!isActive || !closeOnOutside) return;

      window.addEventListener("pointerdown", handleOutside);
      window.addEventListener("focusin", handleOutside);
      onCleanup(() => {
        window.removeEventListener("pointerdown", handleOutside);
        window.removeEventListener("focusin", handleOutside);
      });
    });

    return () => {
      // variables
      const { size = "md", config } = props;
      const nodes = SLOTS.Flatten(slots.default?.());
      const [child] = nodes.length > 1 ? [] : SLOTS.GetElements(nodes);
      const trigger =
        nodes.length > 0 ? (
          child
        ) : (
          <Button
            variant="borderless"
            color="gray"
            shape="circle"
            size={size}
            icon={{ element: config?.icon ?? <Icon icon="Info" /> }}
            aria-label={config?.texts?.trigger ?? t("ToggleTip.Trigger")}
          />
        );

      const renderPanel = () => {
        const {
          class: className,
          style,
          "aria-label": ariaLabel,
          "aria-labelledby": ariaLabelledBy,
          "aria-describedby": ariaDescribedBy,
          ...attributes
        } = attrs as Record<string, string | undefined>;
        const slotContent = slots.content?.();
        const content = SLOTS.IsEmpty(slotContent) ? props.content : slotContent;
        const isPlainText =
          typeof content === "string" ||
          typeof content === "number" ||
          (content === slotContent && SLOTS.GetText(slotContent) !== undefined);

        return (
          <Teleport to="body">
            {/* mousedown durdurulur ki tetikleyicinin içinde bulunduğu Popover bunu dışarı tıklama sayıp kapanmasın */}
            <div
              {...mergeProps(attributes, { onMousedown: stopPropagation, onKeydown: handlePanelKeyDown })}
              ref={_panel}
              id={panelId}
              class={[
                "har-toggle-tip",
                resolvedDirection.value,
                ...Utils.GetClassName(undefined, undefined, undefined, undefined, size),
                { "has-arrow": settings.value.arrow, "is-entered": entered.value },
                className,
              ]}
              style={style as StyleValue}
              role="dialog"
              aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? config?.texts?.panel ?? t("ToggleTip.Panel"))}
              aria-labelledby={ariaLabelledBy}
              aria-describedby={ariaDescribedBy ?? (isPlainText ? contentId : undefined)}
              tabindex={-1}
            >
              <div id={contentId} class="content">
                {content}
              </div>
            </div>
          </Teleport>
        );
      };

      return (
        // Satır ya da kart gibi tıklanabilir bir kapsayıcı, tetikleyici tıklamasıyla tetiklenmesin
        <span ref={_wrapper} class="har-toggle-tip-wrapper" onClick={stopPropagation}>
          <span ref={_trigger} class="trigger" onClick={handleTriggerClick} onKeydown={handleTriggerKeyDown}>
            {trigger
              ? cloneVNode(trigger, {
                  "aria-expanded": isOpen.value,
                  "aria-haspopup": "dialog",
                  "aria-controls": visible.value ? panelId : undefined,
                })
              : nodes}
          </span>

          {mounted.value && visible.value ? renderPanel() : null}
        </span>
      );
    };
  },
  {
    name: "ToggleTip",
    // Nitelikler, class ve style panele gider
    inheritAttrs: false,
    props: {
      content: null,
      size: { default: "md" },
      open: { type: Boolean, default: undefined },
      defaultOpen: Boolean,
      config: null,
    },
    emits: {
      "update:open": (_open: boolean) => true,
    },
    slots: Object as SlotsType<IToggleTipSlots>,
  },
);

export default ToggleTip;
