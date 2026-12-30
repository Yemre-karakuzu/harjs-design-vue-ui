import { Teleport, computed, defineComponent, nextTick, onMounted, ref, shallowRef, watch } from "vue";
import type { CSSProperties, PropType } from "vue";
import type Props from "./Props";
import "../../../assets/css/components/form/select/styles.css";
import Input from "../input/Input";
import type { IInputExposed } from "../input/IProps";
import Chip from "../../data-display/chip";
import Checkbox from "../checkbox";
import type { Option } from "../../../libs/infrastructure/types";
import Utils from "../../../libs/infrastructure/shared/Utils";
import { Icon } from "../../icons";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ISelectLocale from "../../../libs/core/application/locales/select/ISelectLocale";
import SelectTR from "../../../libs/core/application/locales/select/tr";
import SelectEN from "../../../libs/core/application/locales/select/en";
import { filterOptions, hasOption, isSameOption, toggleOption, toggleOptions } from "./helpers";

// Seçenek listesi ile alan arasındaki boşluk (px): --space-4. Odak çerçevesi görünür kalır.
const OPTIONS_GAP = 4;

// Liste açılış animasyonu bitmeden arama alanına odaklanmak sayfayı kaydırır (ms)
const SEARCH_FOCUS_DELAY = 250;

const Select = defineComponent(
  (props: Props, { attrs, emit, expose }) => {
    // refs
    const _arSelect = ref<HTMLDivElement | null>(null);
    const _singleInput = ref<IInputExposed | null>(null);
    const _multipleInput = ref<HTMLDivElement | null>(null);
    const _placeholder = ref<HTMLSpanElement | null>(null);
    const _options = ref<HTMLDivElement | null>(null);
    const _searchField = ref<IInputExposed | null>(null);

    // states
    const open = ref(false);
    const filteredOptions = shallowRef<Option[]>(props.options ?? []);
    const searchText = ref("");
    // Tekli seçimde liste açıkken alana yazılan arama metni
    const typedText = ref("");
    const navigationIndex = ref(0);
    const placeholderWidth = ref(0);

    // hooks
    const { t } = useTranslation<ISelectLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: SelectTR,
      en: SelectEN,
    });
    useValidationScroll(_arSelect, () => props.validation);
    expose({ focus: () => _singleInput.value?.focus() });

    // variables
    const selectedOptions = computed<Option[]>(() => (props.multiple ? ((props.modelValue as Option[]) ?? []) : []));
    const selectedOption = computed(() => (props.multiple ? undefined : (props.modelValue as Option | undefined)));
    // Floating alanda zorunluluk işareti boşken placeholder'ın, seçimden sonra etiketin yanında durur
    const isRequired = computed(() => Boolean(props.required) || Boolean(props.validation));
    const placeholderText = computed(
      () => `${props.placeholder ?? ""}${isRequired.value && props.placeholder ? " *" : ""}`,
    );
    const inputText = computed(() => (open.value ? typedText.value : (selectedOption.value?.text ?? "")));
    const createText = computed(() => (props.multiple ? searchText.value : typedText.value));
    const canCreate = computed(
      () =>
        Boolean(props.onCreate) &&
        searchText.value.length > 0 &&
        !(props.options ?? []).some((option) => option.text.toLowerCase() === searchText.value.toLowerCase()),
    );
    const selectedFilteredCount = computed(
      () => filteredOptions.value.filter((option) => hasOption(selectedOptions.value, option)).length,
    );
    const allFilteredSelected = computed(
      () => filteredOptions.value.length > 0 && selectedFilteredCount.value === filteredOptions.value.length,
    );

    // methods
    const change = (next: Option | Option[] | undefined) => emit("update:modelValue", next as never);

    const openOptions = () => {
      typedText.value = "";
      navigationIndex.value = 0;
      open.value = true;
    };

    const closeOptions = () => {
      open.value = false;
      searchText.value = "";
    };

    const handleToggle = () => {
      if (props.disabled || props.readonly) return;
      props.onClick?.();
      if (open.value) closeOptions();
      else openOptions();
    };

    const handleType = (value: string) => {
      if (!open.value) {
        // Kapalı alanda seçili metnin sonuna yazılan karakter arama sayılmaz, yalnızca listeyi açar
        const isSearch = !selectedOption.value;
        openOptions();
        if (!isSearch) return;
      }
      typedText.value = value;
      searchText.value = value;
    };

    const handleSelect = (option: Option) => {
      if (props.multiple) {
        change(toggleOption(selectedOptions.value, option));
        return;
      }
      change(option);
      closeOptions();
    };

    const handleSelectAll = () => change(toggleOptions(selectedOptions.value, filteredOptions.value));

    const handleClear = (event: MouseEvent) => {
      event.stopPropagation();
      change(props.multiple ? [] : undefined);
      closeOptions();
    };

    const handleCreate = (event: MouseEvent) => {
      event.stopPropagation();
      if (!createText.value) return;
      props.onCreate?.({ value: "", text: createText.value });
      closeOptions();
    };

    const handlePosition = () => {
      const options = _options.value;
      const anchor = _singleInput.value?.input ?? _multipleInput.value;
      if (!options || !anchor) return;

      const optionsRect = options.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      const top =
        anchorRect.top > window.innerHeight / 2
          ? anchorRect.top - optionsRect.height - OPTIONS_GAP
          : anchorRect.top + anchorRect.height + OPTIONS_GAP;

      options.style.visibility = "visible";
      options.style.opacity = "1";
      options.style.top = `${top + window.scrollY}px`;
      options.style.left = `${anchorRect.left + window.scrollX}px`;
      options.style.minWidth = "var(--size-200)";
      options.style.width = `${anchorRect.width}px`;
    };

    const handleKeys = (event: KeyboardEvent) => {
      const { key } = event;
      const count = filteredOptions.value.length;
      // Düğmelerin ve "Tümünü seç" satırının kendi Enter davranışı vardır
      const isOnButton = Boolean((event.target as HTMLElement).closest?.('button, [role="button"]'));

      if (key === "ArrowUp" || key === "ArrowLeft") {
        if (count > 0) navigationIndex.value = navigationIndex.value > 0 ? navigationIndex.value - 1 : count - 1;
      } else if (key === "ArrowDown" || key === "ArrowRight") {
        if (count > 0) navigationIndex.value = navigationIndex.value >= count - 1 ? 0 : navigationIndex.value + 1;
      } else if (key === "Enter" && !isOnButton) {
        const option = filteredOptions.value[navigationIndex.value];
        if (!option) return;
        // Liste açıkken Enter seçer; içinde bulunulan formu göndermez
        event.preventDefault();
        handleSelect(option);
      } else if (key === "Escape") {
        closeOptions();
      }
    };

    // Tıklama sırasında ikon değişip DOM'dan kopabilir; bu yüzden hedef yerine olayın yoluna bakılır
    const handleClickOutside = (event: MouseEvent) => {
      const path = event.composedPath();
      // Liste body'ye taşınır; tetikleyicinin dışında sayılırsa menü seçimden önce kapanır
      if ((_arSelect.value && path.includes(_arSelect.value)) || (_options.value && path.includes(_options.value)))
        return;
      closeOptions();
    };

    const renderRequiredMark = () =>
      isRequired.value ? (
        <span class="required" aria-hidden="true">
          {" *"}
        </span>
      ) : null;

    const renderClear = (hasValue: boolean) =>
      props.config?.clear === true && hasValue && !props.disabled && !props.readonly ? (
        <button type="button" class="clear" aria-label={t("Select.Clear.Text")} onClick={handleClear}>
          <Icon icon="X" size={16} />
        </button>
      ) : null;

    const renderArrow = () => (
      <span class="toggle-arrow" aria-hidden="true">
        <Icon icon={open.value ? "ChevronUp" : "ChevronDown"} size={16} />
      </span>
    );

    const renderCreateField = () => (
      <div class="no-options-field" onClick={handleCreate}>
        {createText.value ? (
          <span class="add-item">
            <span class="plus">+</span>
            {createText.value}
          </span>
        ) : (
          <span class="text">{t("Select.Empty.Text")}</span>
        )}
      </div>
    );

    const renderMultiple = () => {
      // variables
      const status = props.status as Extract<Props, { multiple: true }>["status"];
      const hasValue = selectedOptions.value.length > 0;
      const clip = `calc(${placeholderWidth.value}px + 7px)`;
      const clipStyle: CSSProperties | undefined =
        hasValue && !props.label && placeholderWidth.value > 0
          ? {
              clipPath: `polygon(-15px 0, 10px -5px, 10px 5px, ${clip} 5px, ${clip} -5px, 100% -70px, calc(100% + 5px) calc(100% + 5px), -5px calc(100% + 5px))`,
            }
          : undefined;

      // refs
      const _selectionClassName = [
        "selections",
        ...Utils.GetClassName(
          props.variant,
          undefined,
          props.validation?.text ? "red" : "gray",
          props.border,
          props.size,
        ),
        props.disabled ? "disabled" : undefined,
      ];

      return (
        <div class="wrapper">
          <div class={_selectionClassName} style={clipStyle} onClick={handleToggle}>
            <div class="items">
              {props.selectionCount && hasValue ? (
                <span class="selection-count">{t("Select.SelectionCount.Text", selectedOptions.value.length)}</span>
              ) : null}

              {props.selectionCount
                ? null
                : selectedOptions.value.map((option) => (
                    <Chip
                      key={`${option.value}-${option.text}`}
                      variant={status?.selected?.variant || "outlined"}
                      color={status?.selected?.color || "primary"}
                      text={option.text}
                      size={status?.selected?.size || props.size}
                      border={{ radius: "full" }}
                      onDelete={
                        props.disabled || props.readonly
                          ? undefined
                          : () => change(selectedOptions.value.filter((item) => !isSameOption(item, option)))
                      }
                    />
                  ))}
            </div>

            {renderClear(hasValue)}
            {renderArrow()}
          </div>

          <span ref={_placeholder} class={["placeholder", hasValue ? "visible" : "hidden"]} onClick={handleToggle}>
            {props.placeholder}
            {renderRequiredMark()}
          </span>
        </div>
      );
    };

    const renderSingle = () => {
      // variables
      const { validation } = props;
      const { class: _className, ...attributes } = attrs;

      return (
        <div class="single">
          <Input
            {...attributes}
            ref={_singleInput}
            variant={props.variant}
            color={validation?.text ? "red" : props.color}
            border={props.border?.radius ? { radius: props.border.radius } : undefined}
            size={props.size}
            upperCase={props.upperCase}
            placeholder={props.placeholder}
            label={props.label}
            required={isRequired.value}
            validation={
              validation
                ? { ...validation, text: props.config?.validation?.text === "visible" ? validation.text : "" }
                : undefined
            }
            disabled={props.disabled}
            readonly={props.readonly}
            modelValue={inputText.value}
            onUpdate:modelValue={handleType}
            onClick={handleToggle}
          />

          <span class="actions">
            {renderClear(Boolean(selectedOption.value))}
            {renderArrow()}
          </span>
        </div>
      );
    };

    const renderOption = (option: Option, index: number) => {
      // variables
      const isSelected = props.multiple
        ? selectedOptions.value.some((item) => item.value === option.value)
        : selectedOption.value?.value === option.value;

      return (
        <li
          key={`${option.value}-${option.text}`}
          role="option"
          aria-selected={isSelected}
          class={{ selected: isSelected, "navigate-with-arrow-keys": navigationIndex.value === index }}
          onClick={() => handleSelect(option)}
        >
          {props.multiple ? <Checkbox modelValue={isSelected} readonly tabindex={-1} aria-hidden /> : null}
          <span>{option.text}</span>
        </li>
      );
    };

    const renderOptions = () => (
      <div ref={_options} class="har-select-options">
        {props.multiple ? (
          <div class="search-field">
            <Input
              ref={_searchField}
              variant="outlined"
              placeholder={t("Select.Search.Placeholder")}
              modelValue={searchText.value}
              onUpdate:modelValue={(value: string) => {
                searchText.value = value;
              }}
            />
          </div>
        ) : null}

        {props.multiple && filteredOptions.value.length > 0 ? (
          <div
            class={["select-all", allFilteredSelected.value ? "selected" : undefined]}
            role="button"
            tabindex={0}
            onClick={handleSelectAll}
            onKeydown={(event: KeyboardEvent) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              handleSelectAll();
            }}
          >
            <Checkbox modelValue={allFilteredSelected.value} readonly tabindex={-1} aria-hidden />
            <span class="label">{t(allFilteredSelected.value ? "Select.ClearAll.Text" : "Select.SelectAll.Text")}</span>
            <span class="count">
              {selectedFilteredCount.value}/{filteredOptions.value.length}
            </span>
          </div>
        ) : null}

        {filteredOptions.value.length > 0 ? (
          <ul role="listbox" aria-multiselectable={props.multiple || undefined}>
            {canCreate.value ? <li>{renderCreateField()}</li> : null}
            {filteredOptions.value.map(renderOption)}
          </ul>
        ) : props.onCreate ? (
          renderCreateField()
        ) : (
          <div class="no-options-field">
            <span class="text">{t("Select.Empty.Text")}</span>
          </div>
        )}
      </div>
    );

    // effects
    // Seçenekler dışarıdan değişince arama metnine göre yeniden süzülür
    watch(
      () => JSON.stringify(props.options),
      () => {
        filteredOptions.value = filterOptions(props.options, searchText.value);
      },
    );

    // onSearch verilmişse liste sunucudan gelecek yeni seçeneklere kadar olduğu gibi kalır
    watch(searchText, (value) => {
      navigationIndex.value = 0;
      if (value.length > 0 && props.onSearch) props.onSearch(value);
      else filteredOptions.value = filterOptions(props.options, value);
    });

    // Çoklu seçimde her seçimden sonra arama temizlenir; sıradaki seçenek tüm listeden aranır
    watch(selectedOptions, () => {
      if (props.multiple) searchText.value = "";
    });

    // Seçim ya da arama listenin ve alanın yüksekliğini değiştirir; liste alana göre yeniden yerleşir
    watch([filteredOptions, () => props.modelValue], () => nextTick(handlePosition), { flush: "post" });

    watch(
      navigationIndex,
      () =>
        _options.value
          ?.querySelector(".navigate-with-arrow-keys")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      { flush: "post" },
    );

    watch(
      open,
      (isOpen, _previous, onCleanup) => {
        const input = _singleInput.value?.input;

        if (!isOpen) {
          if (input) input.placeholder = props.placeholder ? placeholderText.value : "";
          return;
        }

        handlePosition();
        // Alan aramaya açılırken seçili değer yer tutucu olarak görünür kalır
        if (input) input.placeholder = selectedOption.value?.text || placeholderText.value;

        const focusTimer = setTimeout(() => _searchField.value?.focus(), SEARCH_FOCUS_DELAY);

        window.addEventListener("blur", closeOptions);
        window.addEventListener("resize", handlePosition);
        document.addEventListener("click", handleClickOutside);
        document.addEventListener("keydown", handleKeys);

        onCleanup(() => {
          clearTimeout(focusTimer);
          window.removeEventListener("blur", closeOptions);
          window.removeEventListener("resize", handlePosition);
          document.removeEventListener("click", handleClickOutside);
          document.removeEventListener("keydown", handleKeys);
        });
      },
      { flush: "post" },
    );

    // Yüzen etiketin çerçevede açtığı boşluk, etiketin genişliği kadardır
    const measurePlaceholder = () => {
      placeholderWidth.value = _placeholder.value?.getBoundingClientRect().width ?? 0;
    };
    watch([() => props.placeholder, () => props.multiple, () => selectedOptions.value.length > 0], measurePlaceholder, {
      flush: "post",
    });
    onMounted(measurePlaceholder);

    return () => {
      // variables
      const { multiple, label, validation } = props;
      const { class: className, ...attributes } = attrs;

      return (
        <div
          {...(multiple ? attributes : undefined)}
          ref={_arSelect}
          class={["har-select-wrapper", label ? "has-label" : undefined, className]}
        >
          {/* Çoklu seçimde etiket alanın üstünde sabit durur; tekli seçimde Input çizer. */}
          {multiple && label ? (
            <span class="har-input-label">
              {label}
              {renderRequiredMark()}
            </span>
          ) : null}

          <div ref={_multipleInput} class="har-select">
            {multiple ? renderMultiple() : renderSingle()}

            {multiple && validation && props.config?.validation?.text === "visible" ? (
              <span class="har-validation-text">{validation.text}</span>
            ) : null}
          </div>

          {!props.disabled && open.value ? <Teleport to="body">{renderOptions()}</Teleport> : null}
        </div>
      );
    };
  },
  {
    name: "Select",
    // class köke, diğer nitelikler tekli seçimde alana, çoklu seçimde köke gider
    inheritAttrs: false,
    props: {
      options: null,
      modelValue: null,
      multiple: { type: Boolean as unknown as PropType<never> },
      selectionCount: { type: Boolean as unknown as PropType<never> },
      variant: { default: "outlined" },
      status: null,
      color: { default: "gray" },
      border: { default: () => ({ radius: "4" as const }) },
      size: { default: "md" },
      label: null,
      placeholder: null,
      validation: null,
      upperCase: Boolean,
      required: Boolean,
      disabled: Boolean,
      readonly: Boolean,
      onSearch: null,
      onClick: null,
      onCreate: null,
      config: { default: () => ({ clear: true, validation: { text: "visible" as const } }) },
    },
    emits: { "update:modelValue": (_option: never) => true },
  },
);

export default Select;
