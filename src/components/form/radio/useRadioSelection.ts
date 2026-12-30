import { computed, ref } from "vue";
import type { IRadioModel, RadioValue } from "./IProps";
import { useRadioGroup } from "./group/context";

/** Radio ve Radio.Card'ın seçimi: sırayla kendi `v-model`i, grubun değeri, kendi iç durumu geçerlidir. */
const useRadioSelection = (props: IRadioModel & { name?: string }, emit: (value: RadioValue) => void) => {
  // states
  const uncontrolled = ref<RadioValue | null | undefined>(props.defaultValue);

  // hooks
  const group = useRadioGroup();

  // variables
  const own = computed<RadioValue>(() => props.value ?? true);
  const selected = computed(() => {
    if (props.modelValue !== undefined) return props.modelValue;
    return group ? (group.value ?? null) : undefined;
  });
  /** Seçimi dışarıdan gelen değer belirliyorsa `false`. */
  const isUncontrolled = computed(() => selected.value === undefined);
  const isChecked = computed(() => (isUncontrolled.value ? uncontrolled.value : selected.value) === own.value);
  const name = computed(() => props.name ?? group?.name);

  // methods
  const select = () => {
    uncontrolled.value = own.value;
    emit(own.value);
    group?.select(own.value);
  };

  return { name, isUncontrolled, isChecked, select };
};

export default useRadioSelection;
