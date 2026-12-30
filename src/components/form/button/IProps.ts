import type { ButtonHTMLAttributes, VNodeChild } from "vue";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IIconProps,
  ISizeProps,
  IUpperCaseProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";

interface IProps
  extends
    IVariantProps,
    IColorProps,
    IBorderProps,
    IIconProps,
    ISizeProps,
    IUpperCaseProps,
    IDisabledProps,
    Omit<ButtonHTMLAttributes, "color" | "disabled"> {
  shape?: "circle" | "square";
  position?: {
    type: "fixed" | "absolute";
    inset: ("top" | "right" | "bottom" | "left")[];
  };
  /**
   * Horizontal alignment of the icon + label inside the button.
   * `icon.position` still controls which side of the text the icon sits on.
   * The difference is visible on `fullWidth` or any stretched control.
   * @default "center"
   */
  align?: "left" | "center" | "right";
  fullWidth?: boolean;
  loading?: boolean;
  spinner?: VNodeChild;
  config?: {
    /**
     * Metnin sağında ikinci bir ikon. `icon` (başta) ile birlikte kullanılınca
     * leading ve trailing ikon aynı anda görünür.
     */
    endIcon?: VNodeChild;
  };
}

export default IProps;
