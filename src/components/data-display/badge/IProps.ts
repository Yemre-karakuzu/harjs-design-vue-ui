import type { HTMLAttributes } from "vue";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IIconProps,
  ISizeProps,
  IStatusProps,
  IUpperCaseProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

export type BadgeConfig = {
  /**
   * Show `{n}+` once `count` is greater than this. Default `99`.
   */
  overflowCount?: number;
  /**
   * Shift the overlay mark from the top-end corner, in pixels: `[x, y]`.
   */
  offset?: [number, number];
  /**
   * Keep a numeric mark when `count` is `0`.
   */
  showZero?: boolean;
};

interface IProps
  extends
    IVariantProps,
    IStatusProps,
    IColorProps,
    ISizeProps,
    IIconProps,
    IBorderProps,
    IDisabledProps,
    IUpperCaseProps,
    Omit<HTMLAttributes, "color"> {
  /**
   * Status label, or the ribbon copy on `Badge.Ribbon`.
   */
  text?: string;
  /**
   * Numeric (or short string) mark. Wraps the default slot when it has content.
   */
  count?: number | string;
  /**
   * Render a status dot instead of a count.
   */
  dot?: boolean;
  config?: BadgeConfig;
}

export interface IRibbonProps extends IStatusProps, IColorProps, IDisabledProps {
  text: string;
  /**
   * Corner of the host. Default `end`.
   */
  placement?: "start" | "end";
}

export default IProps;
