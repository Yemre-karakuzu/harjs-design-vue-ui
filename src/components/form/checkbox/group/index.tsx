import { cloneVNode, defineComponent } from "vue";
import type { SlotsType, VNode } from "vue";
import type Props from "./Props";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import Checkbox from "../Checkbox";
import CheckboxCard from "../card";
import GroupFrame from "./GroupFrame";
import { splitGroupAttributes } from "./helpers";

const CheckboxGroup = defineComponent(
  (props: Props, { attrs, slots }) =>
    () => {
      // variables
      const { root, shared } = splitGroupAttributes(attrs);

      // methods
      const decorate = (child: VNode) => {
        const node = SLOTS.WithDefaults(child, shared);
        // Grup hatalıyken çocuğun kendi rengi de kırmızıya döner
        return props.validation?.text ? cloneVNode(node, { color: "red" }) : node;
      };

      return (
        <GroupFrame
          {...root}
          title={props.title}
          columns={props.columns}
          orientation={props.orientation}
          validation={props.validation}
          allowed={[Checkbox, CheckboxCard]}
          error="Checkbox.Group can only have Checkbox or Checkbox.Card elements as children."
          decorate={decorate}
        >
          {slots.default}
        </GroupFrame>
      );
    },
  {
    name: "CheckboxGroup",
    inheritAttrs: false,
    props: { title: null, columns: null, orientation: null, validation: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default CheckboxGroup;
