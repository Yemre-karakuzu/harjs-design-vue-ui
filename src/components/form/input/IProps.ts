import type { InputHTMLAttributes, VNode } from "vue";
import type {
  IBorderProps,
  IColorProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps
  extends
    IVariantProps<{ component: "input" }>,
    IColorProps,
    IBorderProps,
    ISizeProps,
    IUpperCaseProps,
    IValidationProps,
    Omit<InputHTMLAttributes, "color" | "size" | "value" | "disabled" | "required"> {
  /** Controlled (`v-model`) metin. `v-model.number` ve `v-model.trim` da çalışır. */
  modelValue?: string | number;
  /** Uncontrolled başlangıç değeri. */
  defaultValue?: string | number;
  modelModifiers?: { number?: boolean; trim?: boolean };
  /** `number` niteleyicisi varken sayı, diğer durumda metin döner. */
  "onUpdate:modelValue"?: (value: never) => void;
  /** Alanın üstünde sabit duran etiket (Standard Input). Verilmezse placeholder yüzen etiket olur. */
  label?: string;
  disabled?: boolean;
  required?: boolean;
  config?: {
    /** type="password" iken sağdaki göster/gizle düğmesi. Varsayılan: true. */
    passwordToggle?: boolean;
    locale?: Intl.LocalesArgument;
  };
}

/** Varsayılan slot'a yalnızca `Input.Icon`, `Input.AddonBefore` ve `Input.AddonAfter` yazılır. */
export interface IInputSlots {
  default?: () => VNode[];
}

/** Template ref ile erişilenler. */
export interface IInputExposed {
  input: HTMLInputElement | null;
  focus: () => void;
  select: () => void;
}

export default IProps;
