import { defineComponent, ref } from "vue";
import type { SlotsType } from "vue";
import type { ICardContentProps } from "./IProps";
import "../../../../assets/css/components/form/checkbox-card/styles.css";
import Utils from "../../../../libs/infrastructure/shared/Utils";
import type { Color, Variants } from "../../../../libs/infrastructure/types";
import type {
  IBorderProps,
  IChildrenSlots,
  IValidationProps,
} from "../../../../libs/infrastructure/types/IGlobalProps";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";
import Title from "../../../data-display/typography/title/Title";
import Paragraph from "../../../data-display/typography/paragraph/Paragraph";
import { getCardLook } from "./helpers";

interface IFrameProps extends ICardContentProps, IBorderProps, IValidationProps {
  role: "checkbox" | "radio";
  checked: boolean;
  disabled?: boolean;
  variant?: Variants;
  color?: Color;
  onToggle: () => void;
}

/** Checkbox.Card ve Radio.Card'ın ortak kutusu; kontrolün kendisi varsayılan slot ile gelir. */
const CardFrame = defineComponent(
  (props: IFrameProps, { attrs, slots }) => {
    // refs
    const _wrapper = ref<HTMLDivElement | null>(null);

    // hooks
    useValidationScroll(_wrapper, () => props.validation);

    // methods
    const handleToggle = () => {
      if (!props.disabled) props.onToggle();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== " " && event.key !== "Enter") return;

      event.preventDefault();
      handleToggle();
    };

    return () => {
      // variables
      const { title, description, icon, disabled, validation } = props;
      const look = getCardLook({ ...props, invalid: Boolean(validation?.text) });

      // refs
      const _cardClassName = [
        "har-checkbox-card",
        props.checked ? "checked" : "unchecked",
        ...Utils.GetClassName(look.variant, undefined, look.color, props.border),
        disabled ? "disabled" : undefined,
        icon ? "has-icon" : undefined,
      ];

      return (
        <div ref={_wrapper} class="har-checkbox-card-wrapper">
          <div
            {...attrs}
            class={[_cardClassName, attrs.class]}
            role={props.role}
            aria-checked={props.checked}
            aria-disabled={disabled || undefined}
            tabindex={disabled ? -1 : 0}
            onClick={handleToggle}
            onKeydown={handleKeyDown}
          >
            <div class={["content", props.orientation === "horizontal" ? "horizontal" : "vertical"]}>
              {icon ? <span class="icon">{icon}</span> : null}
              {title ? (
                <Title size="md" fontWeight="600">
                  {() => title}
                </Title>
              ) : null}
              {description ? <Paragraph size="xs">{() => description}</Paragraph> : null}
            </div>

            {slots.default?.()}
          </div>

          {validation?.text ? <div class="har-validation-text">{validation.text}</div> : null}
        </div>
      );
    };
  },
  {
    name: "CheckboxCardFrame",
    inheritAttrs: false,
    props: {
      role: { required: true },
      checked: { type: Boolean, required: true },
      disabled: Boolean,
      variant: null,
      color: null,
      border: null,
      title: null,
      description: null,
      icon: null,
      orientation: null,
      validation: null,
      onToggle: { required: true },
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default CardFrame;
