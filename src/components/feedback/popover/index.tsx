import { Teleport, cloneVNode, defineComponent, ref, useId, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IPopoverSlots } from "./IProps";
import "../../../assets/css/components/feedback/popover/styles.css";
import Button from "../../form/button";
import Typography from "../../data-display/typography";
import { calculatePopoverPosition } from "./position";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IPopoverLocale from "../../../libs/core/application/locales/popover/IPopoverLocale";
import PopoverTR from "../../../libs/core/application/locales/popover/tr";
import PopoverEN from "../../../libs/core/application/locales/popover/en";

const { Title, Paragraph } = Typography;

const EXIT_MS = 180;

// İç içe açılan panellerde Escape yalnızca en üsttekini kapatır
const popoverStack: symbol[] = [];

const Popover = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    const _instanceId = Symbol("har-popover");
    const _wrapper = ref<HTMLDivElement | null>(null);
    const _panel = ref<HTMLDivElement | null>(null);
    const _trigger = ref<HTMLDivElement | null>(null);
    let _positionFrame = 0;

    // states
    const open = ref(false);

    // hooks
    const uid = useId();
    const { t } = useTranslation<IPopoverLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: PopoverTR,
      en: PopoverEN,
    });
    const { mounted, active, entered, visible } = usePresence(open, {
      exitMs: EXIT_MS,
      onEntered: () => _panel.value?.focus({ preventScroll: true }),
    });

    // variables
    const panelId = `${uid}-panel`;
    const titleId = `${uid}-title`;
    const messageId = `${uid}-message`;

    // methods
    const close = () => {
      open.value = false;
    };

    const confirm = (value: boolean) => {
      props.onConfirm?.(value);
      close();
    };

    const updatePosition = () => {
      const panel = _panel.value;
      const trigger = _trigger.value;
      if (!panel || !trigger) return;

      const next = calculatePopoverPosition(trigger.getBoundingClientRect(), panel.getBoundingClientRect(), {
        width: window.innerWidth,
        height: window.innerHeight,
      });

      panel.style.top = `${next.top}px`;
      panel.style.left = `${next.left}px`;
    };

    const schedulePosition = () => {
      if (_positionFrame) return;
      _positionFrame = window.requestAnimationFrame(() => {
        _positionFrame = 0;
        updatePosition();
      });
    };

    const handleClickOutside = (event: Event) => {
      const target = event.target as Node | null;
      if (!target || _panel.value?.contains(target) || _wrapper.value?.contains(target)) return;
      close();
    };

    const handleKeys = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        OVERLAY.TrapTab(event, _panel.value);
        return;
      }

      if (event.key !== "Escape" || popoverStack[popoverStack.length - 1] !== _instanceId) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };

    const handleTriggerClick = (event: MouseEvent) => {
      event.stopPropagation();
      open.value = !open.value;
    };

    // effects
    // Açıkken panelin, tetikleyicinin ya da sayfanın değişen konumunu izle
    watch(
      active,
      (isActive, _previous, onCleanup) => {
        if (!isActive) return;

        updatePosition();

        const observer = new ResizeObserver(schedulePosition);
        if (_panel.value) observer.observe(_panel.value);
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

    // Paneller arasındaki sırayı tut; kapanınca, odak başka bir yere geçmediyse tetikleyiciye geri ver
    watch(active, (isActive, _previous, onCleanup) => {
      if (!isActive) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      popoverStack.push(_instanceId);

      onCleanup(() => {
        popoverStack.splice(popoverStack.lastIndexOf(_instanceId), 1);

        const focused = document.activeElement;
        if (focused !== document.body && !_panel.value?.contains(focused)) return;
        previousFocus?.focus({ preventScroll: true });
      });
    });

    // Dinleyiciler bir sonraki görevde eklenir ki paneli açan olay onu hemen kapatmasın
    watch([active, () => props.windowBlur], ([isActive, windowBlur], _previous, onCleanup) => {
      if (!isActive) return;

      const timeout = window.setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeys);
        if (!windowBlur) window.addEventListener("blur", close);
      }, 0);

      onCleanup(() => {
        window.clearTimeout(timeout);
        document.removeEventListener("mousedown", handleClickOutside);
        document.removeEventListener("keydown", handleKeys);
        window.removeEventListener("blur", close);
      });
    });

    return () => {
      // variables
      const { title, message, onConfirm, fullWidth, config } = props;
      const nodes = SLOTS.Flatten(slots.default?.());
      const [child] = SLOTS.GetElements(nodes);
      const trigger =
        child && nodes.length === 1
          ? cloneVNode(child, {
              "aria-expanded": open.value,
              "aria-haspopup": "dialog",
              "aria-controls": visible.value ? panelId : undefined,
            })
          : nodes;

      const renderPanel = () => {
        const content = SLOTS.Resolve(slots.content, props.content);

        return (
          <Teleport to="body">
            <div
              ref={_panel}
              id={panelId}
              class={["har-popover", { "is-confirm": onConfirm, "is-entered": entered.value }]}
              style={STYLE.Compact({ width: STYLE.ToLength(config?.width) })}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? titleId : undefined}
              aria-describedby={message ? messageId : undefined}
              tabindex={-1}
            >
              {title ? (
                <div class="title">
                  <Title id={titleId} size="sm">
                    {() => title}
                  </Title>
                </div>
              ) : null}

              {message ? (
                <Paragraph id={messageId} class="message" size="sm">
                  {() => message}
                </Paragraph>
              ) : null}

              {content ? (
                <div class="content" style={STYLE.Compact({ maxHeight: STYLE.ToLength(config?.maxHeight) })}>
                  {content}
                </div>
              ) : null}

              {onConfirm ? (
                <div class="footer">
                  <Button variant="outlined" color="gray" size="sm" onClick={() => confirm(false)}>
                    {() => config?.buttons?.cancel ?? t("Popover.Cancel")}
                  </Button>
                  <Button color="green" size="sm" onClick={() => confirm(true)}>
                    {() => config?.buttons?.okay ?? t("Popover.Okay")}
                  </Button>
                </div>
              ) : null}
            </div>
          </Teleport>
        );
      };

      return (
        <div ref={_wrapper} class={["har-popover-wrapper", { "full-width": fullWidth }]}>
          {mounted.value && visible.value ? renderPanel() : null}

          <div ref={_trigger} onMousedown={(event) => event.stopPropagation()} onClick={handleTriggerClick}>
            {trigger}
          </div>
        </div>
      );
    };
  },
  {
    name: "Popover",
    props: {
      title: null,
      message: null,
      content: null,
      onConfirm: null,
      windowBlur: Boolean,
      fullWidth: Boolean,
      config: null,
    },
    slots: Object as SlotsType<IPopoverSlots>,
  },
);

export default Popover;
export { calculatePopoverPosition } from "./position";
