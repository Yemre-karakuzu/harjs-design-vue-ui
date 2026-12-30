import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/button-group/styles.css";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import Alert from "../../../feedback/alert";
import { splitGroupAttributes } from "../../checkbox/group/helpers";
import Button from "../Button";

const ERROR = "Button.Group can only have Button elements as children.";

const ButtonGroup = defineComponent(
  (props: IProps, { attrs, slots }) => {
    // refs
    let _reported = false;

    return () => {
      // variables
      const nodes = SLOTS.Flatten(slots.default?.());
      const { root, shared } = splitGroupAttributes(attrs);
      const invalid = nodes.some((node) => node.type !== Button);

      if (invalid && !_reported) {
        _reported = true;
        console.error(ERROR);
      }

      return (
        <div role="group" {...root} class={["har-button-group", root.class]}>
          {invalid ? (
            <Alert status="danger" message={ERROR} />
          ) : (
            nodes.map((node) => SLOTS.WithDefaults(node, { variant: props.variant, color: props.color, ...shared }))
          )}
        </div>
      );
    };
  },
  {
    name: "ButtonGroup",
    inheritAttrs: false,
    props: {
      variant: { default: "outlined" },
      color: { default: "gray" },
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default ButtonGroup;
