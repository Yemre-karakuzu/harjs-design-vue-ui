import { Teleport, cloneVNode, computed, defineComponent, onMounted, ref, useId, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/tooltip/styles.css";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";
import { calculateTooltipPosition } from "./position";
import type { TooltipDirection } from "./position";

const Tooltip = defineComponent(
  (props: IProps, { slots }) => {
    // refs
    const _trigger = ref<HTMLDivElement | null>(null);
    const _tooltip = ref<HTMLDivElement | null>(null);
    let _positionFrame = 0;
    // Hover ve focus ayrı tutulur; ikisinden biri varken açık kalır.
    let _hovered = false;
    let _focused = false;

    // states
    const mounted = ref(false);
    const internalOpen = ref(false);
    const ready = ref(false);
    const resolvedDirection = ref<TooltipDirection>(props.direction ?? "top");

    // hooks
    const id = useId();

    // variables
    const tooltipId = `har-tooltip-${id}`;
    const isOpen = computed(() => props.open ?? internalOpen.value);

    // methods
    const syncOpen = () => {
      internalOpen.value = _hovered || _focused;
    };

    const show = () => {
      _hovered = true;
      syncOpen();
    };

    const hideFromPointer = () => {
      _hovered = false;
      syncOpen();
    };

    const showFromFocus = (event: FocusEvent) => {
      // Fare ve dokunmayla gelen odak, işaretçi ayrılınca ipucunu açık tutmasın; yalnız klavye odağı sayılır
      if (!(event.target as HTMLElement).matches(":focus-visible")) return;
      _focused = true;
      syncOpen();
    };

    const hideFromFocus = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (next && _trigger.value?.contains(next)) return;
      _focused = false;
      syncOpen();
    };

    const dismiss = () => {
      _hovered = false;
      _focused = false;
      internalOpen.value = false;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !internalOpen.value || props.open !== undefined) return;
      event.stopPropagation();
      dismiss();
    };

    const updatePosition = () => {
      const trigger = _trigger.value;
      const tooltip = _tooltip.value;
      if (!trigger || !tooltip) return;

      const next = calculateTooltipPosition({
        triggerRect: trigger.getBoundingClientRect(),
        tooltipRect: tooltip.getBoundingClientRect(),
        direction: props.direction ?? "top",
        viewport: { width: window.innerWidth, height: window.innerHeight },
      });

      tooltip.style.top = `${next.top}px`;
      tooltip.style.left = `${next.left}px`;
      resolvedDirection.value = next.direction;
    };

    const schedulePosition = () => {
      if (_positionFrame) return;
      _positionFrame = window.requestAnimationFrame(() => {
        _positionFrame = 0;
        updatePosition();
      });
    };

    // effects
    onMounted(() => {
      mounted.value = true;
    });

    // İpucu DOM'a girince konumu ölç; giriş geçişi için iki frame sonra görünür yap
    watch(
      [_tooltip, () => props.direction],
      ([tooltip, direction], _previous, onCleanup) => {
        resolvedDirection.value = direction ?? "top";
        if (!tooltip) {
          ready.value = false;
          return;
        }

        updatePosition();

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          ready.value = true;
          return;
        }

        let inner = 0;
        const outer = window.requestAnimationFrame(() => {
          inner = window.requestAnimationFrame(() => {
            ready.value = true;
          });
        });

        onCleanup(() => {
          window.cancelAnimationFrame(outer);
          window.cancelAnimationFrame(inner);
        });
      },
      { flush: "post" },
    );

    // Açıkken sayfa kayar, boyutlanır ya da içerik değişirse konumu tazele
    watch(
      _tooltip,
      (tooltip, _previous, onCleanup) => {
        if (!tooltip) return;

        const resizeObserver = new ResizeObserver(schedulePosition);
        const mutationObserver = new MutationObserver((records) => {
          if (records.every((record) => tooltip.contains(record.target))) return;
          schedulePosition();
        });

        window.addEventListener("resize", schedulePosition);
        window.addEventListener("scroll", schedulePosition, { capture: true, passive: true });
        resizeObserver.observe(tooltip);
        mutationObserver.observe(document.body, { attributes: true, childList: true, subtree: true });

        onCleanup(() => {
          window.removeEventListener("resize", schedulePosition);
          window.removeEventListener("scroll", schedulePosition, true);
          resizeObserver.disconnect();
          mutationObserver.disconnect();
          window.cancelAnimationFrame(_positionFrame);
          _positionFrame = 0;
        });
      },
      { flush: "post" },
    );

    return () => {
      // variables
      const nodes = SLOTS.Flatten(slots.default?.());
      const [child] = SLOTS.GetElements(nodes);
      const describedBy = [child?.props?.["aria-describedby"], isOpen.value ? tooltipId : undefined]
        .filter(Boolean)
        .join(" ");
      const trigger =
        child && nodes.length === 1 ? cloneVNode(child, { "aria-describedby": describedBy || undefined }) : nodes;

      return (
        <div class="har-tooltip-wrapper">
          <div
            ref={_trigger}
            onMouseenter={show}
            onMouseleave={hideFromPointer}
            onFocusin={showFromFocus}
            onFocusout={hideFromFocus}
            onClick={dismiss}
            onKeydown={handleKeyDown}
          >
            {trigger}
          </div>

          {mounted.value && isOpen.value ? (
            <Teleport to="body">
              <div
                ref={_tooltip}
                id={tooltipId}
                role="tooltip"
                class={["har-tooltip", resolvedDirection.value, ready.value ? "is-ready" : undefined]}
              >
                {Array.isArray(props.text) ? (
                  props.text.map((line, index) => (
                    <span key={`${index}:${line}`} class="text">
                      <span class="bullet" aria-hidden="true">
                        &#8226;
                      </span>
                      <span>{line}</span>
                    </span>
                  ))
                ) : (
                  <span class="text">{props.text}</span>
                )}
              </div>
            </Teleport>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Tooltip",
    props: {
      text: { required: true },
      direction: { default: "top" },
      open: { type: Boolean, default: undefined },
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Tooltip;
