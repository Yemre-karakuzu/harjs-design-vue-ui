import { computed, defineComponent, nextTick, ref, useId } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/form/segmented-control/styles.css";
import { indicatorPosition, nextEnabledIndex } from "./helpers";

const NAVIGATION_KEYS = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"];

const SegmentedControl = defineComponent(
  (props: IProps, { emit }) => {
    // refs
    const _inputs = new Map<string, HTMLInputElement>();

    // states
    const uncontrolled = ref(props.defaultValue ?? props.options.find((option) => !option.disabled)?.value);

    // hooks
    const autoName = useId();

    // variables
    const current = computed(() => props.modelValue ?? uncontrolled.value);
    const selectedIndex = computed(() => props.options.findIndex((option) => option.value === current.value));
    const disabledList = computed(() => props.options.map((option) => Boolean(props.disabled || option.disabled)));

    // methods
    // Üst bileşen yeni değeri kabul etmezse tarayıcının işaretlediği radio geri alınır
    const syncInputs = () =>
      nextTick(() =>
        _inputs.forEach((input, value) => {
          input.checked = value === current.value;
        }),
      );

    const select = (index: number) => {
      const option = props.options[index];
      if (!option || disabledList.value[index]) return;
      if (props.modelValue === undefined) uncontrolled.value = option.value;
      emit("update:modelValue", option.value);
      syncInputs();
    };

    // Native radio okları her tarayıcıda aynı davranmıyor; Caner'in sırasına göre biz yönetiyoruz.
    const handleKeyDown = (event: KeyboardEvent, index: number) => {
      if (!NAVIGATION_KEYS.includes(event.key)) return;
      event.preventDefault();
      const next = nextEnabledIndex(index, disabledList.value, event.key);
      if (next < 0 || next === index) return;
      select(next);
      _inputs.get(props.options[next].value)?.focus();
    };

    return () => (
      <div
        role="radiogroup"
        class={["har-segmented-control", `size-${props.size}`, props.disabled ? "is-disabled" : undefined]}
      >
        {selectedIndex.value >= 0 ? (
          <span
            class="indicator"
            aria-hidden="true"
            style={indicatorPosition(selectedIndex.value, props.options.length)}
          />
        ) : null}
        {props.options.map((option, index) => {
          const checked = index === selectedIndex.value;
          const disabled = disabledList.value[index];
          const focusable = checked || (selectedIndex.value < 0 && index === disabledList.value.indexOf(false));

          return (
            <label
              key={option.value}
              class={["option", checked ? "is-selected" : undefined, disabled ? "is-disabled" : undefined]}
            >
              <input
                ref={(element) => {
                  if (element) _inputs.set(option.value, element as HTMLInputElement);
                  else _inputs.delete(option.value);
                }}
                type="radio"
                name={props.name ?? autoName}
                value={option.value}
                checked={checked}
                disabled={disabled}
                aria-label={option["aria-label"]}
                tabindex={focusable ? 0 : -1}
                onChange={() => select(index)}
                onKeydown={(event: KeyboardEvent) => handleKeyDown(event, index)}
              />
              <span class="content">
                {option.icon ? (
                  <span class="icon" aria-hidden="true">
                    {option.icon}
                  </span>
                ) : null}
                {option.label !== undefined ? <span class="text">{option.label}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    );
  },
  {
    name: "SegmentedControl",
    props: {
      options: { required: true },
      modelValue: null,
      defaultValue: null,
      size: { default: "md" },
      name: null,
      disabled: Boolean,
    },
    emits: { "update:modelValue": (_value: string) => true },
  },
);

export default SegmentedControl;
