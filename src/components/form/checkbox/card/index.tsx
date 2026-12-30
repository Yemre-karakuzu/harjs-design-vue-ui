import { computed, defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { ICardSlots } from "./IProps";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import Checkbox from "../Checkbox";
import CardFrame from "./CardFrame";
import { getControlLook } from "./helpers";

const CheckboxCard = defineComponent(
  (props: IProps, { attrs, slots, emit }) => {
    // states
    const uncontrolled = ref(props.defaultValue ?? false);

    // variables
    const isChecked = computed(() => props.modelValue ?? uncontrolled.value);

    // methods
    const handleToggle = () => {
      const next = !isChecked.value;
      if (props.modelValue === undefined) uncontrolled.value = next;
      emit("update:modelValue", next);
    };

    return () => {
      // variables
      const { size, disabled, name, value, id } = props;
      const look = getControlLook({ ...props, invalid: Boolean(props.validation?.text) });

      return (
        <CardFrame
          {...attrs}
          role="checkbox"
          checked={isChecked.value}
          disabled={disabled}
          variant={props.variant}
          color={props.color}
          border={props.border}
          title={props.title}
          description={props.description}
          icon={SLOTS.Resolve(slots.icon, props.icon)}
          orientation={props.orientation}
          validation={props.validation}
          onToggle={handleToggle}
        >
          {() => (
            <Checkbox
              variant={look.variant}
              color={look.color}
              size={size}
              modelValue={isChecked.value}
              disabled={disabled}
              name={name}
              value={value}
              id={id}
              tabindex={-1}
              readonly
            />
          )}
        </CardFrame>
      );
    };
  },
  {
    name: "CheckboxCard",
    inheritAttrs: false,
    props: {
      modelValue: { type: Boolean, default: undefined },
      defaultValue: Boolean,
      title: null,
      description: null,
      icon: null,
      orientation: { default: "vertical" },
      variant: { default: "outlined" },
      color: { default: "white" },
      border: { default: () => ({ radius: "6" as const }) },
      size: { default: "sm" },
      disabled: Boolean,
      validation: null,
      name: null,
      value: null,
      id: null,
    },
    emits: { "update:modelValue": (_value: boolean) => true },
    slots: Object as SlotsType<ICardSlots>,
  },
);

export default CheckboxCard;
