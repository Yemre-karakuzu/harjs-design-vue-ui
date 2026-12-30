import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { isTokenColor } from "../tokenColor";

const Blockquote = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const token = isTokenColor(props.color!);

      // refs
      const _blockquoteClassName = [
        "har-typography-blockquote",
        props.align,
        token ? props.color : undefined,
        `size-${props.size}`,
        props.fontWeight ? `font-weight-${props.fontWeight}` : undefined,
      ];

      return (
        <blockquote class={_blockquoteClassName} style={token ? undefined : { borderLeftColor: props.color }}>
          {slots.default?.()}
          {props.cite ? <footer class="cite">{props.cite}</footer> : null}
        </blockquote>
      );
    },
  {
    name: "Blockquote",
    props: {
      color: { default: "gray" },
      align: { default: "left" },
      size: { default: "md" },
      fontWeight: null,
      cite: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Blockquote;
