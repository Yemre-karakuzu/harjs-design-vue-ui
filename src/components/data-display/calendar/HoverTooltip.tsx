import { Teleport, defineComponent, onBeforeUnmount, onMounted, onUpdated, ref } from "vue";
import { getTooltipTransform } from "./helpers";

/** Etkinliğin üstünde duran imleci izleyen kutu. Yalnız imleç etkinliğe girince çizilir. */
const HoverTooltip = defineComponent(
  (props: { x: number; y: number }, { slots }) => {
    // refs
    const _tooltip = ref<HTMLDivElement | null>(null);
    let _last = { x: props.x, y: props.y };

    // methods
    const position = () => {
      const node = _tooltip.value;
      if (!node) return;

      node.style.top = `${_last.y}px`;
      node.style.left = `${_last.x}px`;
      node.style.transform = getTooltipTransform(_last.x, _last.y, window.innerWidth, window.innerHeight);
    };

    const handleMouseMove = (event: MouseEvent) => {
      _last = { x: event.clientX, y: event.clientY };
      position();
    };

    // effects
    onMounted(() => {
      position();
      window.addEventListener("mousemove", handleMouseMove);
    });
    onUpdated(position);
    onBeforeUnmount(() => window.removeEventListener("mousemove", handleMouseMove));

    return () => (
      <Teleport to="body">
        <div ref={_tooltip} class="har-calendar-tooltip" role="tooltip">
          {slots.default?.()}
        </div>
      </Teleport>
    );
  },
  {
    name: "Calendar.HoverTooltip",
    props: { x: { type: Number, required: true }, y: { type: Number, required: true } },
  },
);

export default HoverTooltip;
