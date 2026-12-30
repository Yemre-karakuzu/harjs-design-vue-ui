import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { RadioValue } from "../IProps";
import type { ICardSlots } from "../../checkbox/card/IProps";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import Checkbox from "../../checkbox/Checkbox";
import CardFrame from "../../checkbox/card/CardFrame";
import { getControlLook } from "../../checkbox/card/helpers";
import useRadioSelection from "../useRadioSelection";

const RadioCard = defineComponent(
  (props: IProps, { attrs, slots, emit }) => {
    // hooks
    const { name, isChecked, select } = useRadioSelection(props, (value) => emit("update:modelValue", value));

    // methods
    const handleSelect = () => {
      if (!isChecked.value) select();
    };

    return () => {
      // variables
      const { size, disabled, value, id } = props;
      const look = getControlLook({ ...props, invalid: Boolean(props.validation?.text) });

      return (
        <CardFrame
          {...attrs}
          role="radio"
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
          onToggle={handleSelect}
        >
          {() => (
            <Checkbox
              type="radio"
              border={{ radius: "full" }}
              variant={look.variant}
              color={look.color}
              size={size}
              modelValue={isChecked.value}
              disabled={disabled}
              name={name.value}
              value={value === undefined ? undefined : String(value)}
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
    name: "RadioCard",
    inheritAttrs: false,
    props: {
      value: null,
      modelValue: null,
      defaultValue: null,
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
      id: null,
    },
    emits: { "update:modelValue": (_value: RadioValue) => true },
    slots: Object as SlotsType<ICardSlots>,
  },
);

export default RadioCard;
