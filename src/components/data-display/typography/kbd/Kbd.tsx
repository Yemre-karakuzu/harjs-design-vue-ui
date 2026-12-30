import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { isTokenColor } from "../tokenColor";

const Kbd = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const token = isTokenColor(props.color!);

      // refs
      const _kbdClassName = [
        "har-typography-kbd",
        token ? props.color : undefined,
        `size-${props.size}`,
        props.fontWeight ? `font-weight-${props.fontWeight}` : undefined,
      ];

      return (
        <kbd class={_kbdClassName} style={token ? undefined : { borderColor: props.color }}>
          {slots.default?.()}
        </kbd>
      );
    },
  {
    name: "Kbd",
    props: {
      color: { default: "gray" },
      size: { default: "md" },
      fontWeight: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Kbd;
