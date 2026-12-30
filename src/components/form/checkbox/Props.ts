import type { InputHTMLAttributes } from "vue";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

type Props = {
  /** Controlled (`v-model`) değer; React'teki `checked`. */
  modelValue?: boolean;
  /** Uncontrolled başlangıç değeri; React'teki `defaultChecked`. */
  defaultValue?: boolean;
  "onUpdate:modelValue"?: (value: boolean) => void;
  label?: string;
  /** Etiketin altında, etiketle hizalı açıklama metni. */
  description?: string;
  /** Kısmi seçim (Figma Selection = Indeterminate). Seçiliyken etkin olmaz. */
  indeterminate?: boolean;
} & IVariantProps<{ component: "checkbox" }> &
  IColorProps &
  IBorderProps &
  ISizeProps &
  IUpperCaseProps &
  IValidationProps &
  IDisabledProps &
  Omit<InputHTMLAttributes, "size" | "color" | "disabled" | "checked">;

export default Props;
