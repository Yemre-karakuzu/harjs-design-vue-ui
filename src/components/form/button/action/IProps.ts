import type IButtonProps from "../IProps";
import type { Color, Icon, Variants } from "../../../../libs/infrastructure/types";

/** `color`, `size`, `upperCase` ve `icon` menüdeki düğmelere varsayılan olarak geçer. */
interface IProps extends Pick<IButtonProps, "color" | "size" | "upperCase" | "icon"> {
  title?: string;
  variant?: Variants;
  /** Tetikleyici düğmenin rengi. */
  _color?: Color;
  /** Tetikleyici düğmenin ikonu. */
  _icon?: Icon;
}

export default IProps;
