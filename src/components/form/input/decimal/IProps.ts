import type IInputProps from "../IProps";

interface IProps extends Omit<IInputProps, "onUpdate:modelValue"> {
  /** Ondalık ayırıcının alındığı bölge. */
  locale?: Intl.LocalesArgument;
  /** Ondalık ayırıcısı her zaman nokta olan metin; `v-model.number` ile sayı döner. */
  "onUpdate:modelValue"?: (value: never) => void;
}

export default IProps;
