import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import { useLayoutPart } from "./context";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const Content = defineComponent(
  (_props: {}, { slots }) => {
    // hooks
    const part = useLayoutPart("content");

    return () => (
      <main class={["har-content", part.getClass()]} style={part.getStyle()}>
        {slots.default?.()}
      </main>
    );
  },
  { name: "Layout.Content", slots: Object as SlotsType<IChildrenSlots> },
);

export default Content;
