import type { InputHTMLAttributes, VNode, VNodeChild } from "vue";

export type SearchFieldSize = "sm" | "md" | "lg";

interface IProps extends Omit<InputHTMLAttributes, "size" | "value" | "type" | "disabled"> {
  /** Sm 44 / Md 52 / Lg 60px. */
  size?: SearchFieldSize;
  /** Controlled (`v-model`) değer. */
  modelValue?: string;
  /** Uncontrolled başlangıç değeri. */
  defaultValue?: string;
  "onUpdate:modelValue"?: (value: string) => void;
  /** Temizle düğmesine basıldığında; odak inputta kalır. */
  onClear?: () => void;
  /**
   * Alan boşken gösterilecek klavye kısayolu tuşları (ör. `["⌘", "K"]`).
   * Yalnız gerçekten çalışan bir kısayol varsa verilmelidir.
   */
  shortcut?: string[];
  /** Büyüteç yerine gösterilecek ikon; `icon` slot'u verilirse o kullanılır. */
  icon?: VNodeChild;
  disabled?: boolean;
  config?: {
    locale?: Intl.LocalesArgument;
  };
}

export interface ISearchFieldSlots {
  icon?: () => VNode[];
}

export default IProps;
