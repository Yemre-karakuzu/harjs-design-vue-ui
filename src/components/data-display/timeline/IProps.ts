import type { HTMLAttributes, LiHTMLAttributes, OlHTMLAttributes, VNode, VNodeChild } from "vue";
import type { Color, Sizes } from "../../../libs/infrastructure/types";
import type {
  IBorderProps,
  IChildrenSlots,
  IColorProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type TimelineSize = Exclude<Sizes, "xs" | "2xl">;

/** İçeriğin çizgiye göre tarafı. */
export type TimelineSide = "start" | "end";

export type TimelineConnectorType = "solid" | "dashed" | "dotted";

export interface ITimelineConfig {
  /** `alternate` içerikleri sırayla çizginin iki yanına dizer. */
  side?: TimelineSide | "alternate";
  connector?: {
    type?: TimelineConnectorType;
    /** Son öğeden sonra da çizgi gösterir; liste devam ediyorsa kullanılır. */
    last?: boolean;
  };
}

interface IProps
  extends
    IVariantProps<{ component: "timeline" }>,
    IColorProps,
    IBorderProps,
    Omit<OlHTMLAttributes, keyof HTMLAttributes>,
    Omit<HTMLAttributes, "color"> {
  size?: TimelineSize;
  config?: ITimelineConfig;
}

export interface ITimelineItemConfig {
  /** Yalnız Timeline'ın `config.side` değeri `alternate` iken öğenin tarafını sabitler. */
  side?: TimelineSide;
  /** Bu öğeden sonrakine inen çizgi. */
  connector?: { type?: TimelineConnectorType };
}

export interface ITimelineItemProps extends Omit<LiHTMLAttributes, "color" | "title"> {
  title?: VNodeChild;
  description?: VNodeChild;
  /** Çizginin öbür yanındaki içerik, ör. tarih. */
  opposite?: VNodeChild;
  /** İşaretin içi: ikon, sayı ya da Avatar. Verilmezse nokta gösterilir. */
  indicator?: VNodeChild;
  /** Verilmezse Timeline'ın rengi kullanılır. */
  color?: Color;
  config?: ITimelineItemConfig;
}

/** Aynı adlı prop'un yerine geçer; şablonda zengin içerik vermek için kullanılır. */
export interface ITimelineItemSlots extends IChildrenSlots {
  title?: () => VNode[];
  description?: () => VNode[];
  opposite?: () => VNode[];
  indicator?: () => VNode[];
}

export default IProps;
