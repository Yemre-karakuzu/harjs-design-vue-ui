import type IInputProps from "../input/IProps";

export type DateRangeValue = {
  start: string;
  end: string;
};

export interface IMultiple {
  /** Controlled (`v-model`) aralık. */
  modelValue: DateRangeValue;
  "onUpdate:modelValue"?: (value: DateRangeValue) => void;
  direction: "column" | "row";
  multiple: true;
}

export interface ISingle {
  /**
   * Controlled (`v-model`) tarih; ISO metni, `isOnlyClock` ile "HH:mm".
   * `isClock` ile seçilen yerel saat UTC'ye çevrilir: Türkiye'de 17:00, "...T14:00:00.000Z" olur.
   */
  modelValue: string;
  "onUpdate:modelValue"?: (value: string) => void;
  direction?: "column" | "row";
  multiple?: false;
}

type Props = {
  /**
   * Seçilebilecek en erken değer (`modelValue` ile aynı biçimde); öncesi kapatılır.
   * İki tekli DatePicker'ı bağlarken başlangıç değeri, bitiş alanına `min` olarak verilir.
   */
  min?: string;
  config?: {
    locale?: Intl.LocalesArgument;
    isShortcutButtons?: boolean;
    isClock?: boolean;
    isOnlyClock?: boolean;
    isFooterButton?: boolean;
    step?: { minutes?: number };
  };
} & (IMultiple | ISingle) &
  Omit<
    IInputProps,
    "modelValue" | "defaultValue" | "modelModifiers" | "onUpdate:modelValue" | "min" | "type" | "multiple" | "config"
  >;

export default Props;
