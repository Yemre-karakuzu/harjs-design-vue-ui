import type { VNode } from "vue";
import type { Color, Errors, StepProps, ValidationProps } from "../../../libs/infrastructure/types";

export type StepsOrientation = "horizontal" | "vertical";

export type StepsTheme = {
  current?: Color | string;
  completed?: Color | string;
  pending?: Color | string;
};

interface IProps {
  /** Açık adım, `v-model` verilmediğinde `sessionStorage` içinde sayfa yolu ve bu adla saklanır. */
  name: string;
  steps: StepProps[];
  /** Controlled (`v-model`) açık adımın sırası (0'dan başlar). */
  modelValue?: number;
  "onUpdate:modelValue"?: (currentStep: number) => void;
  /**
   * Verilirse ileri gitmeden önce açık adımın kuralları denetlenir. Kuralın `step` değeri 1'den başlar.
   * Hatalar `content` slot'una ve `errors` prop'unu bildiren içerik bileşenlerine geçer.
   */
  validation?: {
    data: object;
    /** `never`: kural dizisi, kendi form tipiyle yazılmış olsa da kabul edilir. */
    rules: ValidationProps<never>[];
  };
  variant?: StepsOrientation;
  /** `variant` ile aynıdır; ikisi de verilirse `variant` kullanılır. */
  direction?: StepsOrientation;
  config?: {
    /** Düğmeler gizlenir ve adıma tıklanamaz; adımı yalnızca `v-model` değiştirir. */
    isAutomatic?: boolean;
    locale?: Intl.LocalesArgument;
    theme?: StepsTheme;
    header?: boolean;
  };
  labels?: {
    back?: string;
    next?: string;
    step?: string;
  };
}

export interface IStepsSlots {
  /** Geri ve İleri düğmelerinin arasına eklenen düğmeler. */
  default?: () => VNode[];
  /** `content` verilmeyen adımların içeriği. */
  content?: (scope: { step: StepProps; index: number; errors: Errors<Record<string, string>> }) => VNode[];
}

export default IProps;
