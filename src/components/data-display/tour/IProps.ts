import type { TourTarget } from "./helpers";
import type { TourPlacement } from "./position";

export type { TourTarget, TourNavState } from "./helpers";
export type { TourPlacement } from "./position";

export type TourStep = {
  /** CSS seçicisi ya da elemanı dönen fonksiyon; template ref'i için `() => _button.value` yazılır. */
  target: TourTarget;
  title?: string;
  description?: string;
  placement?: TourPlacement;
};

interface IProps {
  steps: TourStep[];
  /** Controlled (`v-model:open`). Verilmezse tur sayfa açılınca kendiliğinden başlar. */
  open?: boolean;
  "onUpdate:open"?: (open: boolean) => void;
  /** Controlled (`v-model`) adımın sırası (0'dan başlar). */
  modelValue?: number;
  "onUpdate:modelValue"?: (currentStep: number) => void;
  onSkip?: () => void;
  onFinish?: () => void;
  /** Turun görüldüğü bilgisinin `localStorage` içinde saklandığı ad. */
  name?: string;
  disableCloseOnEsc?: boolean;
  labels?: {
    next?: string;
    previous?: string;
    skip?: string;
    finish?: string;
    step?: string;
  };
  config?: {
    /** `name` verildiğinde tur aynı tarayıcıda yalnızca bir kez kendiliğinden açılır. */
    once?: boolean;
    locale?: Intl.LocalesArgument;
    /** Vurgulanan alan ile hedef arasındaki boşluk (px). */
    padding?: number;
  };
}

export default IProps;
