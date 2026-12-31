import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import { highlightToHtml, registerHighlighter } from "./highlight";

const CodeBase = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const source = props.code ?? SLOTS.GetText(slots.default?.()) ?? "";
      const html = props.highlight ? props.highlight(source, props.lang!) : highlightToHtml(source, props.lang);

      return (
        <pre class="har-typography-code">
          <code innerHTML={html} />
        </pre>
      );
    },
  {
    name: "Code",
    props: {
      code: null,
      lang: { default: "tsx" },
      highlight: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

const Code = Object.assign(CodeBase, { registerHighlighter });

export default Code;
