import type { InputHTMLAttributes, VNodeChild } from "vue";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps
  extends
    IVariantProps<{ component: "switch" }>,
    IColorProps,
    IBorderProps,
    ISizeProps,
    IUpperCaseProps,
    IValidationProps,
    IDisabledProps,
    Omit<InputHTMLAttributes, "size" | "color" | "disabled" | "checked"> {
  /** Controlled (`v-model`) değer; React'teki `checked`. */
  modelValue?: boolean;
  /** Uncontrolled başlangıç değeri; React'teki `defaultChecked`. */
  defaultValue?: boolean;
  "onUpdate:modelValue"?: (value: boolean) => void;
  label?: string;
  /** Etiketin altında, etiketle hizalı açıklama metni. */
  description?: string;
  icon?: {
    checked?: VNodeChild;
    unchecked?: VNodeChild;
  };
}

export default IProps;
