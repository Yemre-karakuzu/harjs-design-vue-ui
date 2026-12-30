import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { isTokenColor } from "../tokenColor";

const Paragraph = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const children = slots.default?.();
      const text = SLOTS.GetText(children);
      const token = props.color != null && isTokenColor(props.color);

      // refs
      const _paragraphClassName = [
        "har-typography-paragraph",
        props.align,
        `size-${props.size}`,
        props.fontWeight ? `font-weight-${props.fontWeight}` : undefined,
        token ? props.color : undefined,
      ];

      return (
        <p class={_paragraphClassName} style={props.color && !token ? { color: props.color } : undefined}>
          {props.upperCase && text !== undefined ? text.toLocaleUpperCase() : children}
        </p>
      );
    },
  {
    name: "Paragraph",
    props: {
      size: { default: "md" },
      align: { default: "left" },
      upperCase: Boolean,
      fontWeight: null,
      color: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Paragraph;
