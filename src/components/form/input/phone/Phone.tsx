import { computed, defineComponent, ref, watch } from "vue";
import type IProps from "./IProps";
import type { IInputExposed } from "../IProps";
import type { Option } from "../../../../libs/infrastructure/types";
import Input from "../Input";
import { AddonBefore } from "../parts";
import Select from "../../select";
import PHONE from "../../../../libs/infrastructure/shared/PHONE";

const Phone = defineComponent(
  (props: IProps, { emit, expose }) => {
    // refs
    const _input = ref<IInputExposed | null>(null);

    // states
    const text = ref(String(props.modelValue ?? props.defaultValue ?? ""));
    const code = ref(props.option);

    // hooks
    expose({
      input: computed(() => _input.value?.input ?? null),
      focus: () => _input.value?.focus(),
      select: () => _input.value?.select(),
    });

    // variables
    const selected = computed(() => props.options?.find((option) => option.value === code.value));

    // methods
    const handleClick = () => {
      const input = _input.value?.input;
      const caret = input?.selectionStart ?? 0;
      input?.setSelectionRange(caret, caret + 1);
    };

    const handleChange = (value: string) => {
      text.value = value;
      emit("update:modelValue", value as never);
    };

    const handleSelect = (option: Option | undefined) => {
      code.value = option === undefined ? undefined : String(option.value);
      emit("update:option", code.value);
    };

    // effects
    watch(
      () => props.modelValue,
      (value) => {
        text.value = String(value ?? "");
      },
    );
    watch(
      () => props.option,
      (option) => {
        code.value = option;
      },
    );

    return () => (
      <Input
        ref={_input}
        type="tel"
        inputmode="decimal"
        style={props.options ? undefined : { borderRadius: "var(--radius-4)" }}
        disabled={props.disabled}
        validation={props.validation}
        modelValue={PHONE.FormatByMask(selected.value?.value as string, text.value)}
        onUpdate:modelValue={handleChange}
        onClick={handleClick}
      >
        {() => (
          <AddonBefore>
            {() => (
              <Select
                options={props.options ?? []}
                disabled={props.disabled}
                validation={props.validation}
                modelValue={selected.value}
                onUpdate:modelValue={handleSelect}
                config={{ validation: { text: "hidden" } }}
              />
            )}
          </AddonBefore>
        )}
      </Input>
    );
  },
  {
    name: "Input.Phone",
    props: {
      modelValue: null,
      modelModifiers: null,
      defaultValue: null,
      options: null,
      option: null,
      validation: null,
      disabled: Boolean,
    },
    emits: {
      "update:modelValue": (_value: never) => true,
      "update:option": (_option: string | undefined) => true,
    },
  },
);

export default Phone;
