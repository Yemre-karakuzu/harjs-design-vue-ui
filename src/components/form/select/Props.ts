import type { InputHTMLAttributes } from "vue";
import type { Color, Option, Sizes, Status, Variants } from "../../../libs/infrastructure/types";
import type {
  IBorderProps,
  IColorProps,
  ISizeProps,
  IUpperCaseProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export interface IMultiple {
  status?: {
    color?: Color;
    selected?: {
      variant?: Variants;
      color?: Color;
      size?: Sizes;
    };
  };
  /** Controlled (`v-model`) seçimler. */
  modelValue: Option[];
  "onUpdate:modelValue"?: (option: Option[]) => void;
  multiple: true;
  /** Seçilen değerleri chip yerine alan içinde adet olarak gösterir. Değerler `v-model` üzerinde kalır. */
  selectionCount?: boolean;
}

export interface ISingle {
  status?: Status;
  /** Controlled (`v-model`) seçim. */
  modelValue: Option | undefined;
  "onUpdate:modelValue"?: (option: Option | undefined) => void;
  multiple?: false;
  selectionCount?: never;
}

type Props = {
  options: Option[];
  /** Alanın üstünde sabit duran etiket. Verilmezse placeholder yüzen etiket olur. */
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  /** Verilirse arama metni değiştikçe çalışır; listeyi süzmek üst bileşenin işidir. */
  onSearch?: (searchText: string) => void;
  onClick?: () => void;
  /** Verilirse listede olmayan metin yeni seçenek olarak eklenebilir. */
  onCreate?: (option: Option) => void;
  config?: {
    clear?: boolean;
    locale?: Intl.LocalesArgument;
    validation?: {
      text: "visible" | "hidden";
    };
  };
} & (IMultiple | ISingle) &
  IVariantProps<{ component: "input" }> &
  IColorProps &
  IBorderProps &
  ISizeProps &
  IUpperCaseProps &
  IValidationProps &
  Omit<
    InputHTMLAttributes,
    "color" | "size" | "value" | "multiple" | "disabled" | "readonly" | "required" | "placeholder" | "onClick"
  >;

export default Props;
