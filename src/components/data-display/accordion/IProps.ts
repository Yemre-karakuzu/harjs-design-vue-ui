import type { HTMLAttributes, VNodeChild } from "vue";

export type AccordionIndicator = "chevron" | "plus" | "plus-minus" | "chevron-close";

export interface IAccordionItem {
  key: string;
  title: VNodeChild;
  content: VNodeChild;
  disabled?: boolean;
}

interface IProps extends HTMLAttributes {
  items: IAccordionItem[];
  /** Aynı anda birden fazla öğenin açık kalmasına izin verir. */
  multiple?: boolean;
  /** Controlled (`v-model`): açık öğelerin anahtarları. */
  modelValue?: string[];
  /** Uncontrolled başlangıçta açık öğeler. */
  defaultValue?: string[];
  "onUpdate:modelValue"?: (value: string[]) => void;
  config?: {
    /** Figma Accordion Header Indicator: Chevron, Plus / close, Plus / minus, Chevron / close. */
    indicator?: AccordionIndicator;
  };
}

export default IProps;
