import type { TextareaHTMLAttributes } from "vue";
import type { IValidationProps } from "../../../../libs/infrastructure/types/IGlobalProps";

interface IProps extends IValidationProps, Omit<TextareaHTMLAttributes, "value" | "disabled"> {
  /** Controlled (`v-model`) metin. */
  modelValue?: string;
  /** Uncontrolled başlangıç metni. */
  defaultValue?: string;
  "onUpdate:modelValue"?: (value: string) => void;
  /** Alanın üstünde sabit duran etiket. */
  label?: string;
  disabled?: boolean;
}

export default IProps;
