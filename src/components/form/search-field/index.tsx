import { computed, defineComponent, mergeProps, nextTick, ref } from "vue";
import type { SlotsType, StyleValue } from "vue";
import type IProps from "./IProps";
import type { ISearchFieldSlots } from "./IProps";
import "../../../assets/css/components/form/search-field/styles.css";
import { Icon } from "../../icons";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ISearchFieldLocale from "../../../libs/core/application/locales/search-field/ISearchFieldLocale";
import SearchFieldTR from "../../../libs/core/application/locales/search-field/tr";
import SearchFieldEN from "../../../libs/core/application/locales/search-field/en";

// Caner: büyüteç ve temizle ikonu Sm 16 / Md 20 / Lg 24px.
const ICON_SIZE = { sm: 16, md: 20, lg: 24 } as const;

const SearchField = defineComponent(
  (props: IProps, { attrs, emit, expose, slots }) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);

    // states
    const uncontrolled = ref(props.defaultValue ?? "");

    // hooks
    const { t } = useTranslation<ISearchFieldLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: SearchFieldTR,
      en: SearchFieldEN,
    });
    expose({ input: _input, focus: () => _input.value?.focus() });

    // variables
    const current = computed(() => props.modelValue ?? uncontrolled.value);

    // methods
    const change = (next: string) => {
      if (props.modelValue === undefined) uncontrolled.value = next;
      emit("update:modelValue", next);
    };

    const handleInput = (event: Event) => {
      change((event.target as HTMLInputElement).value);

      // Üst bileşen yeni değeri kabul etmezse yazılan metin geri alınır
      nextTick(() => {
        if (_input.value && _input.value.value !== current.value) _input.value.value = current.value;
      });
    };

    const handleClear = () => {
      change("");
      emit("clear");
      _input.value?.focus();
    };

    return () => {
      // variables
      const { size = "md", shortcut, disabled } = props;
      const { class: className, style, ...attributes } = attrs;
      const filled = current.value.length > 0;
      const icon = SLOTS.Resolve(slots.icon, props.icon);
      const hasShortcut = !!shortcut && shortcut.length > 0;

      // refs
      const _searchFieldClassName = [
        "har-search-field",
        `size-${size}`,
        filled ? "is-filled" : undefined,
        disabled ? "is-disabled" : undefined,
        className,
      ];

      return (
        <div class={_searchFieldClassName} style={style as StyleValue}>
          {icon ? (
            <span class="search-icon" aria-hidden="true">
              {icon}
            </span>
          ) : (
            <Icon class="search-icon" icon="MagnifyingGlass" size={ICON_SIZE[size]} />
          )}
          <input
            aria-label={attributes["aria-labelledby"] ? undefined : t("SearchField.Label")}
            {...mergeProps(attributes, { onInput: handleInput })}
            ref={_input}
            type="search"
            value={current.value}
            disabled={disabled}
            aria-keyshortcuts={hasShortcut ? shortcut.join("+") : undefined}
          />
          {filled && !disabled ? (
            <button type="button" class="clear" aria-label={t("SearchField.Clear")} onClick={handleClear}>
              <Icon icon="X" size={ICON_SIZE[size]} />
            </button>
          ) : null}
          {!filled && hasShortcut ? (
            <span class="shortcut" aria-hidden="true">
              {shortcut.map((key) => (
                <kbd key={key} class="keycap">
                  {key}
                </kbd>
              ))}
            </span>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "SearchField",
    // Nitelikler input'a, class ve style köke gider
    inheritAttrs: false,
    props: {
      size: { default: "md" },
      modelValue: null,
      defaultValue: null,
      shortcut: null,
      icon: null,
      disabled: Boolean,
      config: null,
    },
    emits: {
      "update:modelValue": (_value: string) => true,
      clear: () => true,
    },
    slots: Object as SlotsType<ISearchFieldSlots>,
  },
);

export default SearchField;
