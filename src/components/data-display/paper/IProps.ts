import type { HTMLAttributes, VNode, VNodeChild } from "vue";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

export const PAPER_ELEVATIONS = [0, 1, 2, 3, 4, 6, 8, 12, 16, 24] as const;

export type PaperElevation = (typeof PAPER_ELEVATIONS)[number];

interface IProps extends Omit<HTMLAttributes, "title"> {
  title?: string;
  /** Başlığın yanındaki eylem; `action` slot'u verilirse o kullanılır. */
  action?: VNodeChild;
  elevation?: PaperElevation;
}

export interface IPaperSlots extends IChildrenSlots {
  action?: () => VNode[];
}

export default IProps;
