import type { HTMLAttributes, VNodeChild } from "vue";

export type SegmentedControlSize = "sm" | "md";

export type SegmentedControlOption = {
  value: string;
  /** Görünen metin. Yalnız ikonlu seçeneklerde `aria-label` zorunludur. */
  label?: VNodeChild;
  icon?: VNodeChild;
  disabled?: boolean;
  "aria-label"?: string;
};

interface IProps extends HTMLAttributes {
  options: SegmentedControlOption[];
  /** Controlled (`v-model`) seçili değer. */
  modelValue?: string;
  /** Uncontrolled başlangıç değeri; verilmezse ilk etkin seçenek. */
  defaultValue?: string;
  "onUpdate:modelValue"?: (value: string) => void;
  /** Sm 36 / Md 44px. */
  size?: SegmentedControlSize;
  /** Radio grubunun adı; form gönderiminde kullanılır. */
  name?: string;
  disabled?: boolean;
}

export default IProps;
