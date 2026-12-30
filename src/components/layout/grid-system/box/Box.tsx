import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

const DIRECTION_CLASS = {
  "flex-start": "is-start",
  center: "is-center",
  "flex-end": "is-end",
} as const;

const Box = defineComponent(
  (props: IProps, { slots }) =>
    () => (
      <div
        class={["har-box", DIRECTION_CLASS[props.direction ?? "flex-start"]]}
        style={props.gap != null ? { gap: STYLE.ToLength(props.gap) } : undefined}
      >
        {slots.default?.()}
      </div>
    ),
  {
    name: "Box",
    props: { direction: { default: "flex-start" }, gap: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Box;
