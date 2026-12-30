import type CheckboxProps from "../checkbox/Props";
import type { Color } from "../../../libs/infrastructure/types";

export type RadioValue = string | number | boolean;

export interface IRadioModel {
  /** Seçildiğinde `v-model`e yazılan değer. Verilmezse `true` sayılır. */
  value?: RadioValue;
  /** Controlled (`v-model`) seçili değer; `value` ile eşitse radyo işaretlidir. */
  modelValue?: RadioValue | null;
  /** Uncontrolled başlangıçta seçili değer; React'teki `defaultChecked`. */
  defaultValue?: RadioValue | null;
  "onUpdate:modelValue"?: (value: RadioValue) => void;
}

interface IProps
  extends
    IRadioModel,
    Omit<CheckboxProps, "border" | "indeterminate" | "value" | "modelValue" | "defaultValue" | "onUpdate:modelValue"> {
  trace?: { color: Color };
  pastTrace?: { color: Color };
}

export default IProps;
