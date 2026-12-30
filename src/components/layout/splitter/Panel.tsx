import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type { ISplitterPanelProps } from "./IProps";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const Panel = defineComponent(
  (_props: ISplitterPanelProps, { slots }) =>
    () => <div class="panel">{slots.default?.()}</div>,
  {
    name: "Splitter.Panel",
    // Splitter tarafından okunur; burada yalnız DOM'a geçmesi engellenir
    props: { config: null, onCollapse: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Panel;
