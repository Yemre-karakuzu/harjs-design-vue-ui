import type { HTMLAttributes, VNode, VNodeChild } from "vue";
import type { CardColors } from "../../../libs/infrastructure/types";
import type {
  IBorderProps,
  IChildrenSlots,
  IStatusProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type CardImagePosition = "top" | "overlay" | "start" | "end";

export type CardImage = {
  src: string;
  alt?: string;
  height?: string | number;
  width?: string | number;
  position?: CardImagePosition;
  fit?: "cover" | "contain";
};

interface IProps
  extends
    IVariantProps<{ component: "card" }>,
    IStatusProps<{ component: "card" }>,
    IBorderProps,
    Omit<HTMLAttributes, "color" | "title"> {
  title?: string;
  color?: CardColors;
  /** Başlığın yanındaki eylemler; `actions` slot'u verilirse o kullanılır. */
  actions?: VNodeChild;
  image?: CardImage;
}

export interface ICardSlots extends IChildrenSlots {
  actions?: () => VNode[];
}

export default IProps;
