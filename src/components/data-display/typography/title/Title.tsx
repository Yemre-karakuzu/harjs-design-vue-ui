import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { Sizes } from "../../../../libs/infrastructure/types";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { isTokenColor } from "../tokenColor";

const TITLE_TAG: Record<Sizes, "h1" | "h2" | "h3" | "h4" | "h5" | "h6"> = {
  xs: "h6",
  sm: "h5",
  md: "h4",
  lg: "h3",
  xl: "h2",
  "2xl": "h1",
};

const Title = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const children = slots.default?.();
      const text = SLOTS.GetText(children);
      const token = props.color != null && isTokenColor(props.color);
      const Tag = TITLE_TAG[props.size ?? "md"];

      // refs
      const _titleClassName = [
        "har-typography-title",
        props.align,
        `size-${props.size}`,
        props.fontWeight ? `font-weight-${props.fontWeight}` : undefined,
        token ? props.color : undefined,
      ];

      return (
        <Tag class={_titleClassName} style={props.color && !token ? { color: props.color } : undefined}>
          {props.upperCase && text !== undefined ? text.toLocaleUpperCase() : children}
        </Tag>
      );
    },
  {
    name: "Title",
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

export default Title;
