import type { VNode, VNodeChild } from "vue";
import type CheckboxProps from "../Props";

export interface ICardContentProps {
  title?: string;
  description?: string;
  /** Başlığın yanındaki ikon; `icon` slot'u verilirse o kullanılır. */
  icon?: VNodeChild;
  orientation?: "horizontal" | "vertical";
}

export interface ICardSlots {
  icon?: () => VNode[];
}

type OmittedProps = "label" | "description" | "title" | "upperCase" | "indeterminate";

interface IProps extends Omit<CheckboxProps, OmittedProps>, ICardContentProps {}

export default IProps;
