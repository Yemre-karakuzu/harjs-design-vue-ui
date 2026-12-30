import { computed, defineComponent, nextTick, onMounted, ref } from "vue";
import type IProps from "./IProps";
import type { RadioValue } from "./IProps";
import Checkbox from "../checkbox/Checkbox";
import useRadioSelection from "./useRadioSelection";

// Tarayıcı bir radyoyu işaretleyince aynı adlı diğerini kendisi söndürür; her radyo kendi işaretini buradan geri yazar
const SYNC = new WeakMap<Element, () => void>();

const Radio = defineComponent(
  (props: IProps, { attrs, emit, expose }) => {
    // refs
    const _checkbox = ref<{ input: HTMLInputElement | null } | null>(null);
    const _input = computed(() => _checkbox.value?.input ?? null);

    // hooks
    const { name, isUncontrolled, isChecked, select } = useRadioSelection(props, (value) =>
      emit("update:modelValue", value),
    );
    // Kontrolsüz radyoda işareti tarayıcı tutar; yalnız ilk değer yazılır
    const _initial = isChecked.value;
    expose({ input: _input, focus: () => _input.value?.focus() });

    // methods
    const handleChange = () => {
      select();

      // Üst bileşen yeni değeri kabul etmezse önceki seçim geri işaretlenir
      nextTick(() => {
        if (isUncontrolled.value || isChecked.value) return;
        document.querySelectorAll('input[type="radio"]').forEach((radio) => {
          if ((radio as HTMLInputElement).name === _input.value?.name) SYNC.get(radio)?.();
        });
      });
    };

    // effects
    onMounted(() => {
      const input = _input.value;
      if (!input) return;
      SYNC.set(input, () => {
        if (!isUncontrolled.value) input.checked = isChecked.value;
      });
    });

    return () => {
      // variables
      const { trace, pastTrace, value } = props;

      return (
        <div class="har-radio-wrapper">
          <Checkbox
            {...attrs}
            ref={_checkbox}
            type="radio"
            border={{ radius: "full" }}
            name={name.value}
            value={value === undefined ? undefined : String(value)}
            modelValue={isUncontrolled.value ? undefined : isChecked.value}
            defaultValue={_initial}
            label={props.label}
            description={props.description}
            variant={props.variant}
            color={props.color}
            size={props.size}
            upperCase={props.upperCase}
            disabled={props.disabled}
            validation={props.validation}
            onUpdate:modelValue={handleChange}
          />

          <div>
            {trace?.color ? <span class={["trace", "filled", trace.color]} /> : null}
            {pastTrace?.color ? <span class={["past-trace", "filled", pastTrace.color]} /> : null}
          </div>
        </div>
      );
    };
  },
  {
    name: "Radio",
    // Nitelikler kök yerine input'a, class ise görünen kutuya gider
    inheritAttrs: false,
    props: {
      value: null,
      modelValue: null,
      defaultValue: null,
      name: null,
      label: null,
      description: null,
      variant: null,
      color: null,
      size: null,
      upperCase: Boolean,
      disabled: Boolean,
      validation: null,
      trace: null,
      pastTrace: null,
    },
    emits: { "update:modelValue": (_value: RadioValue) => true },
  },
);

export default Radio;
