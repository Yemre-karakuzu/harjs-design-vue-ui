import { computed, defineComponent, mergeProps, nextTick, ref, useId } from "vue";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/input/textarea.css";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";

// Figma Textarea: Standard Input ile aynı etiket ve çerçeve, çok satırlı ve dikeyde boyutlanabilir.
const Textarea = defineComponent(
  (props: IProps, { attrs, emit, expose }) => {
    // refs
    const _root = ref<HTMLDivElement | null>(null);
    const _input = ref<HTMLTextAreaElement | null>(null);

    // states
    const uncontrolled = ref(props.defaultValue ?? "");

    // hooks
    const generatedId = useId();
    useValidationScroll(_root, () => props.validation);
    expose({ input: _input, focus: () => _input.value?.focus() });

    // variables
    const current = computed(() => props.modelValue ?? uncontrolled.value);

    // methods
    const handleInput = (event: Event) => {
      const { value } = event.target as HTMLTextAreaElement;
      if (props.modelValue === undefined) uncontrolled.value = value;
      emit("update:modelValue", value);

      // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
      nextTick(() => {
        if (_input.value && _input.value.value !== current.value) _input.value.value = current.value;
      });
    };

    return () => {
      // variables
      const { label, validation, disabled } = props;
      const { class: className, ...attributes } = attrs;
      const textareaId = props.id ?? generatedId;
      const errorId = `${textareaId}-error`;

      // refs
      const _textareaClassName = [
        "har-textarea",
        className,
        validation?.text ? "is-error" : undefined,
        disabled ? "disabled" : undefined,
      ];

      return (
        <div ref={_root} class={_textareaClassName}>
          {label ? (
            <label class="label" for={textareaId}>
              {label}
              {validation ? (
                <span class="required" aria-hidden="true">
                  {" *"}
                </span>
              ) : null}
            </label>
          ) : null}

          <textarea
            {...mergeProps(attributes, { onInput: handleInput })}
            ref={_input}
            id={textareaId}
            rows={props.rows}
            disabled={disabled}
            value={current.value}
            aria-invalid={validation?.text ? true : undefined}
            aria-describedby={validation?.text ? errorId : (attributes["aria-describedby"] as string | undefined)}
          />

          {validation?.text ? (
            <span id={errorId} class="har-validation-text">
              {validation.text}
            </span>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Input.Textarea",
    // Nitelikler ve style textarea'ya, class köke gider
    inheritAttrs: false,
    props: {
      modelValue: null,
      defaultValue: null,
      label: null,
      validation: null,
      id: null,
      rows: { default: 4 },
      disabled: Boolean,
    },
    emits: { "update:modelValue": (_value: string) => true },
  },
);

export default Textarea;
