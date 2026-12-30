import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

const Row = defineComponent(
  (_props: IProps, { slots }) =>
    () => <div class="har-row row">{slots.default?.()}</div>,
  {
    name: "Row",
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Row;
