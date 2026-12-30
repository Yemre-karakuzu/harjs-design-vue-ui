import { cloneVNode, computed, defineComponent, provide, reactive, ref, useId } from "vue";
import type { SlotsType, VNode } from "vue";
import type Props from "./Props";
import type { RadioValue } from "../IProps";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";
import GroupFrame from "../../checkbox/group/GroupFrame";
import { splitGroupAttributes } from "../../checkbox/group/helpers";
import Radio from "../Radio";
import RadioCard from "../card";
import { RadioGroupContext } from "./context";

const RadioGroup = defineComponent(
  (props: Props, { attrs, slots, emit }) => {
    // states
    const uncontrolled = ref<RadioValue | null>(props.defaultValue ?? null);

    // hooks
    const id = useId();

    // methods
    const select = (value: RadioValue) => {
      if (props.modelValue === undefined) uncontrolled.value = value;
      emit("update:modelValue", value);
    };

    provide(
      RadioGroupContext,
      reactive({
        // Ad verilmezse de radyolar tek grup olsun; ok tuşları ada göre gezer
        name: computed(() => props.name ?? id),
        value: computed(() => (props.modelValue === undefined ? uncontrolled.value : props.modelValue)),
        select,
      }),
    );

    return () => {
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
          allowed={[Radio, RadioCard]}
          error="Radio.Group can only have Radio or Radio.Card elements as children."
          decorate={decorate}
        >
          {slots.default}
        </GroupFrame>
      );
    };
  },
  {
    name: "RadioGroup",
    inheritAttrs: false,
    props: {
      modelValue: null,
      defaultValue: null,
      name: null,
      title: null,
      columns: null,
      orientation: null,
      validation: null,
    },
    emits: { "update:modelValue": (_value: RadioValue) => true },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default RadioGroup;
