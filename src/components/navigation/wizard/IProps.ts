import type { VNode } from "vue";
import type {
  DrawerPlacement,
  DrawerSizes,
  Errors,
  StepProps,
  ValidationProps,
} from "../../../libs/infrastructure/types";

interface IProps {
  /** `v-model:data`; `data` prop'unu bildiren içerik bileşenlerine kendiliğinden geçer. */
  data?: object;
  "onUpdate:data"?: (data: never) => void;
  /** Açık adım, `v-model` verilmediğinde `sessionStorage` içinde sayfa yolu ve bu adla saklanır. */
  name: string;
  title?: string;
  description?: string;
  steps: StepProps[];
  /** Controlled (`v-model`) açık adımın sırası (0'dan başlar). */
  modelValue?: number;
  "onUpdate:modelValue"?: (currentStep: number) => void;
  onCompleted?: () => void;
  /**
   * Verilirse ilerlemeden ve tamamlamadan önce açık adımın kuralları denetlenir. Kuralın `step` değeri
   * 1'den başlar. Hatalar `content` slot'una ve `errors` prop'unu bildiren içerik bileşenlerine geçer.
   */
  validation?: {
    data: object;
    /** `never`: kural dizisi, kendi form tipiyle yazılmış olsa da kabul edilir. */
    rules: ValidationProps<never>[];
  };
  config?: {
    locale?: Intl.LocalesArgument;
  };
}

/** Sihirbazı bir Drawer içinde açar. `config.freeContent` yalnızca Drawer'a aittir. */
export interface IWizardDrawerProps extends Omit<IProps, "config"> {
  /** `v-model:open` ile bağlanır. */
  open: boolean;
  "onUpdate:open"?: (open: boolean) => void;
  placement?: DrawerPlacement;
  size?: DrawerSizes;
  config?: { locale?: Intl.LocalesArgument; freeContent?: boolean };
}

export interface IWizardSlots {
  /** `content` verilmeyen adımların içeriği. */
  content?: (scope: { step: StepProps; index: number; errors: Errors<Record<string, string>> }) => VNode[];
}

export default IProps;
