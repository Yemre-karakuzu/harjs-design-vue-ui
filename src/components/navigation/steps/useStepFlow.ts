import { computed, onMounted, ref } from "vue";
import type { ValidationProps } from "../../../libs/infrastructure/types";
import useValidation from "../../../libs/core/application/hooks/useValidation";
import { clampStep, getStepClickAction, getStepsStorageKey, parseStoredStep } from "./helpers";

/** Steps ve Wizard'ın ortak prop'ları. */
export interface IStepFlowProps {
  name: string;
  steps: readonly unknown[];
  modelValue?: number;
  validation?: { data: object; rules: ValidationProps<never>[] };
}

interface IOptions {
  isAutomatic?: () => boolean;
  onChange: (step: number) => void;
}

/** Adımlar arasında gezinme: doğrulama, `v-model` ve `sessionStorage`. */
const useStepFlow = (props: IStepFlowProps, { isAutomatic = () => false, onChange }: IOptions) => {
  // states
  const uncontrolled = ref(0);

  // variables
  const stepCount = computed(() => props.steps.length);
  const activeStep = computed(() => clampStep(props.modelValue ?? uncontrolled.value, stepCount.value));
  /** Otomatik akışta adımı üst bileşen yönetir; saklanan değer okunmaz ve yazılmaz. */
  const isStored = computed(() => props.modelValue === undefined && !isAutomatic());

  // hooks
  const { errors, onSubmit, setSubmit } = useValidation<object>(
    () => props.validation?.data ?? {},
    () => (props.validation?.rules ?? []) as unknown as ValidationProps<object>[],
    () => activeStep.value + 1,
  );

  // methods
  const commitStep = (step: number) => {
    const next = clampStep(step, stepCount.value);
    if (props.modelValue === undefined) uncontrolled.value = next;
    if (isStored.value) window.sessionStorage.setItem(getStepsStorageKey(props.name), String(next));
    onChange(next);
    setSubmit(false);
  };

  const getAction = (step: number) =>
    getStepClickAction(step, activeStep.value, {
      isAutomatic: isAutomatic(),
      hasValidation: Boolean(props.validation),
    });

  /** Kural varsa ileri gitmeden önce açık adım denetlenir; daha uzaktaki adımlara atlanamaz. */
  const requestStep = (step: number) => {
    const next = clampStep(step, stepCount.value);
    const action = getAction(next);

    if (action === "commit") commitStep(next);
    if (action !== "validate") return;

    onSubmit((result) => {
      if (result) commitStep(next);
    });
  };

  const complete = (finish: () => void) => {
    const reset = () => {
      if (isStored.value) window.sessionStorage.removeItem(getStepsStorageKey(props.name));
      if (props.modelValue === undefined) uncontrolled.value = 0;
      setSubmit(false);
      finish();
    };

    if (!props.validation) {
      reset();
      return;
    }

    onSubmit((result) => {
      if (result) reset();
    });
  };

  // effects
  // Saklanan adım sunucuda bilinemez; ilk render'dan sonra okunur
  onMounted(() => {
    if (!isStored.value) return;
    const stored = parseStoredStep(window.sessionStorage.getItem(getStepsStorageKey(props.name)), stepCount.value);
    if (stored !== null) uncontrolled.value = stored;
  });

  return { activeStep, stepCount, errors, getAction, requestStep, complete };
};

export default useStepFlow;
