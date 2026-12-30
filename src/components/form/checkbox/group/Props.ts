import type CheckboxProps from "../Props";
import type { IValidationProps } from "../../../../libs/infrastructure/types/IGlobalProps";

export interface IGroupLayoutProps extends IValidationProps {
  title?: string;
  columns?: number;
  orientation?: "horizontal" | "vertical";
}

/** Verilen diğer prop'lar gruptaki her Checkbox'a varsayılan olarak geçer. */
type Props = IGroupLayoutProps &
  Omit<CheckboxProps, "title" | "validation" | "modelValue" | "defaultValue" | "onUpdate:modelValue">;

export default Props;
