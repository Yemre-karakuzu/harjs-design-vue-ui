import type RadioProps from "../IProps";
import type { IRadioModel } from "../IProps";
import type { IGroupLayoutProps } from "../../checkbox/group/Props";

/** Verilen diğer prop'lar gruptaki her Radio'ya varsayılan olarak geçer. */
type Props = IGroupLayoutProps &
  Omit<IRadioModel, "value"> &
  Omit<RadioProps, "title" | "validation" | keyof IRadioModel>;

export default Props;
