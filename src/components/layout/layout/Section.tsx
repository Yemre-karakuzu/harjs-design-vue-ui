import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type { ILayoutSectionProps } from "./IProps";
import { useLayoutPart } from "./context";
import { cssVars } from "./helpers";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const Section = defineComponent(
  (props: ILayoutSectionProps, { slots }) => {
    // hooks
    const part = useLayoutPart("section");

    return () => (
      <section
        class={["har-section", { "full-width": props.fullWidth }, part.getClass()]}
        style={[cssVars({ "--har-layout-section-max-width": props.maxWidth }), part.getStyle()]}
      >
        {slots.default?.()}
      </section>
    );
  },
  {
    name: "Layout.Section",
    props: { fullWidth: Boolean, maxWidth: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Section;
