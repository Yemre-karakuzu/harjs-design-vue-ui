import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

const BREAKPOINTS = ["xl", "lg", "md", "sm", "xs"] as const;

const Column = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const { size } = props;

      // refs
      const _columnClassName: string[] = ["har-col"];
      if (typeof size === "object") {
        Object.entries(size).forEach(([key, value]) => {
          if (value != null) _columnClassName.push(`col-${key}-${value}`);
        });
      } else if (typeof size === "number") {
        BREAKPOINTS.forEach((breakpoint) => _columnClassName.push(`col-${breakpoint}-${size}`));
      } else {
        _columnClassName.push("col");
      }
      if (props.align) _columnClassName.push(props.align);

      return <div class={_columnClassName}>{slots.default?.()}</div>;
    },
  {
    name: "Column",
    props: { size: null, align: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Column;
