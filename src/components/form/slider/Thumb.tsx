import { defineComponent } from "vue";
import type { HTMLAttributes, VNodeChild } from "vue";
import Tooltip from "../../feedback/tooltip";

interface IThumbProps extends HTMLAttributes {
  active: boolean;
  icon?: VNodeChild;
  /** Verilirse değer Tooltip içinde gösterilir. */
  tooltip?: { text: string; open: boolean; side: "top" | "right" };
}

const Thumb = defineComponent(
  (props: IThumbProps) => () => {
    // variables
    const { tooltip, icon } = props;
    const handle = (
      <span class="handle">
        {icon ? (
          <span class="icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </span>
    );

    return (
      <div role="slider" class={["thumb", props.active ? "is-active" : undefined]}>
        {tooltip ? (
          <Tooltip text={tooltip.text} open={tooltip.open} direction={tooltip.side}>
            {() => handle}
          </Tooltip>
        ) : (
          handle
        )}
      </div>
    );
  },
  {
    name: "SliderThumb",
    props: { active: Boolean, icon: null, tooltip: null },
  },
);

export default Thumb;
