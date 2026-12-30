import { cloneVNode, computed, defineComponent, mergeProps, nextTick, onMounted, ref, useId, watch } from "vue";
import type { CSSProperties, SlotsType, StyleValue, VNode } from "vue";
import type IProps from "./IProps";
import type { IInputSlots } from "./IProps";
import "../../../assets/css/components/form/input/styles.css";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import Utils from "../../../libs/infrastructure/shared/Utils";
import { Icon } from "../../icons";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type IInputLocale from "../../../libs/core/application/locales/input/IInputLocale";
import InputTR from "../../../libs/core/application/locales/input/tr";
import InputEN from "../../../libs/core/application/locales/input/en";
import { AddonAfter, AddonBefore, InputIcon } from "./parts";
import { convertToUpperCase } from "./helpers";

const Input = defineComponent(
  (props: IProps, { attrs, emit, expose, slots }) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);
    const _label = ref<HTMLLabelElement | null>(null);

    // states
    const text = ref(String(props.modelValue ?? props.defaultValue ?? ""));
    const labelMaxWidth = ref<number>();
    const labelClipWidth = ref(0);
    const passwordVisible = ref(false);

    // hooks
    const generatedId = useId();
    const { t } = useTranslation<IInputLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: InputTR,
      en: InputEN,
    });
    useValidationScroll(_input, () => props.validation);
    expose({ input: _input, focus: () => _input.value?.focus(), select: () => _input.value?.select() });

    // variables
    // label verilince etiket alanın üstünde sabit durur; placeholder yalnız yer tutucudur.
    const isFloating = computed(() => !props.label);
    // Zorunluluk işareti: required verilmişse ya da validation tanımlıysa görünür
    const isRequired = computed(() => Boolean(props.required) || Boolean(props.validation));

    // methods
    const syncText = () => {
      const next = props.modelValue;
      // v-model.number yazılmakta olan "1." metnini 1 yapar; aynı sayıysa yazılan metin korunur
      if (typeof next === "number" && text.value.trim() !== "" && Number(text.value) === next) return;
      text.value = String(next ?? "");
    };

    const changeText = (next: string) => {
      text.value = next;
      emit("update:modelValue", next as never);

      // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
      nextTick(() => {
        if (props.modelValue !== undefined) syncText();
        if (_input.value && _input.value.value !== text.value) _input.value.value = text.value;
      });
    };

    const handleInput = (event: Event) => {
      const input = event.target as HTMLInputElement;

      if (props.upperCase) {
        // Değeri yazmak imleci sona atar; metnin ortasına yazılırken yerinde kalsın
        const { selectionStart, selectionEnd } = input;
        input.value = convertToUpperCase(input.value);
        if (selectionStart !== null) input.setSelectionRange(selectionStart, selectionEnd);
      }
      changeText(input.value);
    };

    const handleNumberKeyDown = (event: KeyboardEvent) => {
      // Tek karakterlik tuşlar metin yazar; Enter, Tab, oklar ve Ctrl+V gibi kısayollar çalışmaya devam eder
      if (event.key.length > 1 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!/^[0-9]$/.test(event.key)) event.preventDefault();
    };

    const handleNumberChange = (delta: number) => changeText(String((Number(text.value) || 0) + delta));

    const measureLabel = () => {
      const label = _label.value;
      const input = _input.value;
      if (!label || !input) return;

      if (!text.value) {
        labelMaxWidth.value = undefined;
        labelClipWidth.value = 0;
        return;
      }

      // maxWidth kısıtı olmadan doğal genişliği ölç
      const previousMaxWidth = label.style.maxWidth;
      label.style.maxWidth = "none";
      const naturalWidth = label.getBoundingClientRect().width;
      label.style.maxWidth = previousMaxWidth;

      // Label'ın sığabileceği alan: input genişliği - sol offset - sağ boşluk
      const availableWidth = Math.max(0, input.offsetWidth - label.offsetLeft - 8);
      labelMaxWidth.value = availableWidth;
      labelClipWidth.value = Math.min(naturalWidth, availableWidth);
    };

    const renderAddon = (addons: VNode[], position: "before" | "after") =>
      addons.map((child, index) => {
        const isFirst = index === 0;
        const isLast = index === addons.length - 1 && addons.length > 1;

        return (
          <div
            key={child.key ?? `addon-${position}-${index}`}
            class={[
              `addon-${position}`,
              position === "after" && isFirst && addons.length > 1 ? "n-first" : "first",
              !isFirst && !isLast ? "middle" : undefined,
              isLast ? "last" : undefined,
            ]}
          >
            {child}
          </div>
        );
      });

    const renderPasswordToggle = () => (
      <span key="password-toggle" class="icon end password-toggle">
        <button
          type="button"
          aria-label={t(passwordVisible.value ? "Input.Password.Hide" : "Input.Password.Show")}
          aria-pressed={passwordVisible.value}
          disabled={props.disabled}
          onMousedown={(event: MouseEvent) => event.preventDefault()}
          onClick={() => {
            passwordVisible.value = !passwordVisible.value;
          }}
        >
          <Icon icon={passwordVisible.value ? "EyeSlash" : "Eye"} size={16} />
        </button>
      </span>
    );

    // effects
    watch(() => props.modelValue, syncText);

    // Yüzen etiketin çerçevede açtığı boşluk, metin ya da etiket değişince yeniden ölçülür
    watch([text, () => props.placeholder, _label], measureLabel, { flush: "post" });

    // Alan genişleyip daraldığında etiketin sığacağı yer değişir
    onMounted(() => {
      measureLabel();
      const resizeObserver = new ResizeObserver(measureLabel);
      watch(
        _input,
        (input, _previous, onCleanup) => {
          if (!input) return;
          resizeObserver.observe(input);
          onCleanup(() => resizeObserver.disconnect());
        },
        { immediate: true },
      );
    });

    return () => {
      // variables
      const { label, placeholder, type, disabled, validation, config } = props;
      const { style, ...attributes } = attrs;
      const inputId = props.id ?? generatedId;
      const elements = SLOTS.GetElements(slots.default?.());
      const icons = elements.filter((element) => element.type === InputIcon).map((element) => cloneVNode(element));
      const hasPasswordToggle = type === "password" && config?.passwordToggle !== false;
      const inputType = hasPasswordToggle && passwordVisible.value ? "text" : type;
      const hasText = text.value !== "";
      const requiredMark = isRequired.value ? (
        <span class="required" aria-hidden="true">
          {" *"}
        </span>
      ) : null;

      if (hasPasswordToggle) icons.push(renderPasswordToggle());

      // Yüzen etiketin geldiği yerde alanın üst çizgisi kesilir
      const clip = `calc(${labelClipWidth.value}px + 7px)`;
      const clipStyle: CSSProperties | undefined =
        isFloating.value && hasText && labelClipWidth.value > 0 && placeholder
          ? {
              clipPath: `polygon(-15px 0, 10px -8px, 10px 8px, ${clip} 8px, ${clip} -8px, 100% -70px, calc(100% + 5px) calc(100% + 5px), -5px calc(100% + 5px))`,
            }
          : undefined;

      // refs
      const _wrapperClassName = [
        "har-input-wrapper",
        ...Utils.GetClassName(
          props.variant,
          undefined,
          validation?.text ? "red" : props.color,
          props.border,
          props.size,
        ),
        attrs.class,
        disabled ? "disabled" : undefined,
      ];

      const field = (
        <div class={_wrapperClassName} style={validation?.text ? { marginBottom: "var(--space-20)" } : undefined}>
          {renderAddon(
            elements.filter((element) => element.type === AddonBefore),
            "before",
          )}

          <div class="har-input">
            {icons.length > 0 ? <div class="icon-element">{icons}</div> : null}

            {isFloating.value && placeholder ? (
              <label
                ref={_label}
                class={hasText ? "visible" : "hidden"}
                style={hasText ? STYLE.Compact({ maxWidth: STYLE.ToLength(labelMaxWidth.value) }) : undefined}
              >
                {placeholder}
                {requiredMark}
              </label>
            ) : null}

            <div class="input" style={STYLE.Compact({ width: STYLE.ToLength(props.width) })}>
              <input
                {...mergeProps(attributes, {
                  onInput: handleInput,
                  onKeydown: type === "number" ? handleNumberKeyDown : undefined,
                })}
                ref={_input}
                id={inputId}
                type={inputType === "number" ? "text" : inputType}
                inputmode={props.inputmode ?? (type === "number" ? "numeric" : undefined)}
                placeholder={
                  isFloating.value && placeholder ? `${placeholder}${isRequired.value ? " *" : ""}` : placeholder
                }
                value={text.value}
                disabled={disabled}
                required={props.required}
                style={[style as StyleValue, clipStyle]}
              />

              {!disabled && type === "number" ? (
                <div class="handle-number-button">
                  <span onClick={() => handleNumberChange(1)}>
                    <Icon icon="ChevronUp" size={12} fill="var(--color-icon-secondary)" />
                  </span>

                  <span onClick={() => handleNumberChange(-1)}>
                    <Icon icon="ChevronDown" size={12} fill="var(--color-icon-secondary)" />
                  </span>
                </div>
              ) : null}
            </div>

            {validation?.text ? <span class="har-validation-text">{validation.text}</span> : null}
          </div>

          {renderAddon(
            elements.filter((element) => element.type === AddonAfter),
            "after",
          )}
        </div>
      );

      if (isFloating.value) return field;

      return (
        <div class="har-input-field">
          <label class="har-input-label" for={inputId}>
            {label}
            {requiredMark}
          </label>
          {field}
        </div>
      );
    };
  },
  {
    name: "Input",
    // Nitelikler çerçeve yerine input'a gider; class ikisine birden yazılır (ör. pin-input boyutu)
    inheritAttrs: false,
    props: {
      modelValue: null,
      modelModifiers: null,
      defaultValue: null,
      label: null,
      variant: { default: "outlined" },
      color: { default: "gray" },
      border: { default: () => ({ radius: "4" as const }) },
      size: { default: "md" },
      upperCase: Boolean,
      validation: null,
      config: null,
      id: null,
      type: null,
      inputmode: null,
      placeholder: null,
      width: null,
      disabled: Boolean,
      required: Boolean,
    },
    emits: { "update:modelValue": (_value: never) => true },
    slots: Object as SlotsType<IInputSlots>,
  },
);

export default Input;
