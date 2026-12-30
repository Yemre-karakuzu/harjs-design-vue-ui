import { inject } from "vue";
import type { InjectionKey } from "vue";
import type { RadioValue } from "../IProps";

export interface IRadioGroupContext {
  name: string;
  /** Grubun seçili değeri; grup seçimi yönetmiyorsa `undefined`. */
  value: RadioValue | null | undefined;
  select: (value: RadioValue) => void;
}

export const RadioGroupContext: InjectionKey<IRadioGroupContext> = Symbol("RadioGroup");

export const useRadioGroup = () => inject(RadioGroupContext, null);
