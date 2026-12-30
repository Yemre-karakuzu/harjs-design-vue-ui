import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/divider/styles.css";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const Divider = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const children = slots.default?.();
      const labeled = !SLOTS.IsEmpty(children);

      // refs
      const _dividerClassName = [
        "har-divider",
        props.color,
        `is-${props.orientation}`,
        `is-${props.variant}`,
        labeled ? `align-${props.align}` : undefined,
        labeled ? "has-label" : undefined,
      ];

      return (
        <div
          role="separator"
          aria-orientation={props.orientation}
          class={_dividerClassName}
          style={props.config?.margin != null ? { margin: STYLE.ToLength(props.config.margin) } : undefined}
        >
          <span class="line" aria-hidden="true" />
          {labeled ? <span class="label">{children}</span> : null}
          {labeled ? <span class="line" aria-hidden="true" /> : null}
        </div>
      );
    },
  {
    name: "Divider",
    props: {
      orientation: { default: "horizontal" },
      variant: { default: "solid" },
      align: { default: "center" },
      color: { default: "gray" },
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Divider;
