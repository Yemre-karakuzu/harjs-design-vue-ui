import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import { useLayoutPart } from "./context";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const Footer = defineComponent(
  (_props: {}, { slots }) => {
    // hooks
    const part = useLayoutPart("footer");

    return () => (
      <footer class={["har-footer", part.getClass()]} style={part.getStyle()}>
        {slots.default?.()}
      </footer>
    );
  },
  { name: "Layout.Footer", slots: Object as SlotsType<IChildrenSlots> },
);

export default Footer;
