import type IInputProps from "../IProps";

interface IProps extends Omit<IInputProps, "modelValue" | "defaultValue" | "modelModifiers" | "onUpdate:modelValue"> {
  /** Kutu sayısı. */
  character: number;
  /** Controlled (`v-model`) kod; kutulardaki rakamların birleşimi. */
  modelValue?: string;
  "onUpdate:modelValue"?: (value: string) => void;
}

export default IProps;
