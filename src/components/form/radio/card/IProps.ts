import type { IRadioModel } from "../IProps";
import type CheckboxCardProps from "../../checkbox/card/IProps";

interface IProps
  extends IRadioModel, Omit<CheckboxCardProps, "value" | "modelValue" | "defaultValue" | "onUpdate:modelValue"> {}

export default IProps;
