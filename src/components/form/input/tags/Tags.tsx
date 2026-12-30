import { computed, defineComponent, mergeProps, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from "vue";
import type { StyleValue } from "vue";
import type IProps from "./IProps";
import "../../../../assets/css/components/form/input/tags.css";
import Chip from "../../../data-display/chip";
import { Icon } from "../../../icons";
import Utils from "../../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../../libs/core/application/hooks/useValidationScroll";
import type IInputLocale from "../../../../libs/core/application/locales/input/IInputLocale";
import InputTR from "../../../../libs/core/application/locales/input/tr";
import InputEN from "../../../../libs/core/application/locales/input/en";
import type { InputTagRejection, InputTagRejectReason } from "../../../../libs/infrastructure/types";
import { convertToUpperCase } from "../helpers";
import { addTags, getTagKeys, highlightAfterRemoval, moveHighlight, removeTag, splitTags, updateTag } from "./helpers";
import type { ITagRules } from "./helpers";

const DEFAULT_DELIMITER = ",";

const REJECT_MESSAGE: Record<InputTagRejectReason, keyof IInputLocale> = {
  max: "Input.Tags.Rejected.Max",
  duplicate: "Input.Tags.Rejected.Duplicate",
  invalid: "Input.Tags.Rejected.Invalid",
};

type Editing = { index: number; text: string; invalid?: boolean };

// Klavye odağı hep metin alanındadır; oklar etiketler üzerinde yalnızca vurguyu gezdirir.
const Tags = defineComponent(
  (props: IProps, { attrs, emit, expose }) => {
    // refs
    const _input = ref<HTMLInputElement | null>(null);
    const _editInput = ref<HTMLInputElement | null>(null);
    const _root = ref<HTMLDivElement | null>(null);
    // Düzenleme Enter/Escape ile bitince alanın blur olayı ikinci kez kaydetmesin.
    let _isEditing = false;
    const _initial = { tags: props.defaultValue ?? [], text: props.defaultInputValue ?? "" };

    // states
    const innerTags = shallowRef<string[]>(_initial.tags);
    const innerText = ref(_initial.text);
    const highlighted = ref<number | null>(null);
    const editing = shallowRef<Editing | null>(null);
    const announcement = ref("");

    // hooks
    const generatedId = useId();
    const { t } = useTranslation<IInputLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: InputTR,
      en: InputEN,
    });
    useValidationScroll(_root, () => props.validation);
    expose({ input: _input, focus: () => _input.value?.focus(), select: () => _input.value?.select() });

    // variables
    const tags = computed(() => props.modelValue ?? innerTags.value);
    const text = computed(() => props.inputValue ?? innerText.value);
    const delimiter = computed(() => props.config?.delimiter ?? DEFAULT_DELIMITER);
    const isLocked = computed(() => Boolean(props.disabled || props.readonly));
    const isEditable = computed(() => Boolean(props.config?.editable) && !isLocked.value);
    // Controlled değer dışarıdan kısalırsa eski vurgu geçersiz kalır.
    const activeIndex = computed(() =>
      highlighted.value !== null && highlighted.value < tags.value.length ? highlighted.value : null,
    );
    const requiredMessage = computed(() =>
      props.required && tags.value.length === 0 && text.value ? t("Input.Tags.Required") : "",
    );
    const rules = computed<ITagRules>(() => {
      const sanitize = props.sanitize ?? ((value: string) => value.trim());

      return {
        max: props.max,
        overflow: props.config?.overflow,
        duplicates: props.config?.duplicates,
        maxLength: props.maxlength === undefined ? undefined : Number(props.maxlength),
        sanitize: (candidate) => sanitize(props.upperCase ? convertToUpperCase(candidate) : candidate),
        validate: props.validate,
      };
    });

    // methods
    const changeTags = (next: string[]) => {
      if (next === tags.value) return;
      if (props.modelValue === undefined) innerTags.value = next;
      emit("update:modelValue", next);
    };

    const changeText = (next: string) => {
      if (next !== text.value) {
        if (props.inputValue === undefined) innerText.value = next;
        emit("update:inputValue", next);
      }

      // Metin değişmediyse ya da üst bileşen kabul etmediyse Vue alana yazmaz; yazılan karakter geri alınır
      nextTick(() => {
        if (_input.value && _input.value.value !== text.value) _input.value.value = text.value;
      });
    };

    const highlight = (index: number | null, list: string[] = tags.value) => {
      if (index === highlighted.value && (index === null || list === tags.value)) return;
      highlighted.value = index;
      emit("highlight", index === null ? undefined : { index, value: list[index] });
    };

    const highlightWithAnnouncement = (index: number | null) => {
      highlight(index);
      if (index === null) {
        announcement.value = "";
        return;
      }

      let message: keyof IInputLocale = "Input.Tags.Highlighted";
      if (isLocked.value) message = "Input.Tags.Highlighted.ReadOnly";
      else if (isEditable.value) message = "Input.Tags.Highlighted.Editable";
      announcement.value = t(message, tags.value[index]);
    };

    const getRejectMessage = ({ value: rejected, reason }: InputTagRejection) => t(REJECT_MESSAGE[reason], rejected);

    // Adayları ekler; kabul edilmeyenleri çağırana döner ki metin alanda kalabilsin.
    const add = (candidates: string[]) => {
      const result = addTags(tags.value, candidates, rules.value);

      const messages = result.rejected.map(getRejectMessage);
      if (result.added.length > 0) messages.unshift(t("Input.Tags.Added", result.added.join(", ")));

      changeTags(result.tags);
      if (messages.length > 0) announcement.value = messages.join(" ");
      result.rejected.forEach((rejection) => emit("reject", rejection));

      return result.rejected;
    };

    const addText = () => {
      if (add([text.value]).length === 0) changeText("");
    };

    const remove = (index: number, key?: "Backspace" | "Delete") => {
      const removed = tags.value[index];
      const next = removeTag(tags.value, index);

      // Vurgu, silinenin yerine geçen etikete taşınır; sıra aynı kalsa da etiket değiştiği için bildirilir
      highlight(key ? highlightAfterRemoval(key, index, next.length) : null, next);
      changeTags(next);
      announcement.value = t("Input.Tags.Removed", removed);
    };

    const handleClear = () => {
      changeTags([]);
      changeText("");
      highlight(null, []);
      announcement.value = t("Input.Tags.Cleared");
      // Düğme kaybolduğu için odak metin alanına taşınır.
      _input.value?.focus();
    };

    const startEditing = (index: number) => {
      if (!isEditable.value) return;
      _isEditing = true;
      highlight(null);
      editing.value = { index, text: tags.value[index] };
    };

    const stopEditing = (highlightIndex: number | null, list: string[], keepFocus: boolean) => {
      _isEditing = false;
      editing.value = null;
      if (!keepFocus) return;
      highlight(highlightIndex, list);
      _input.value?.focus();
    };

    const commitEditing = (keepFocus: boolean) => {
      const current = editing.value;
      if (!current || !_isEditing) return;

      const previous = tags.value;
      const result = updateTag(previous, current.index, current.text, rules.value);

      if (result.rejection) {
        announcement.value = getRejectMessage(result.rejection);
        emit("reject", result.rejection);
        // Klavyeyle kaydetmede düzeltme fırsatı verilir; alandan çıkılmışsa eski değer korunur.
        if (keepFocus) editing.value = { ...current, invalid: true };
        else stopEditing(null, previous, false);
        return;
      }

      const isRemoved = result.tags.length < previous.length;
      if (isRemoved) announcement.value = t("Input.Tags.Removed", previous[current.index]);
      else if (result.tags !== previous) announcement.value = t("Input.Tags.Updated", result.tags[current.index]);

      changeTags(result.tags);
      stopEditing(isRemoved ? null : current.index, result.tags, keepFocus);
    };

    const handleEditInput = (index: number, event: Event) => {
      const input = event.target as HTMLInputElement;
      if (props.upperCase) input.value = convertToUpperCase(input.value);
      editing.value = { index, text: input.value };
    };

    const handleEditKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;

      if (event.key === "Enter") {
        event.preventDefault();
        commitEditing(true);
      } else if (event.key === "Escape") {
        // Escape yalnızca düzenlemeyi iptal eder; içinde bulunulan Modal kapanmaz.
        event.preventDefault();
        event.stopPropagation();
        if (!editing.value) return;
        const { index } = editing.value;
        stopEditing(null, tags.value, true);
        highlightWithAnnouncement(index);
      }
    };

    const handleInput = (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (props.upperCase) input.value = convertToUpperCase(input.value);
      const next = input.value;
      const { data, inputType } = event as InputEvent;

      highlight(null);

      // Ayırıcı tuştan değil girilen metinden okunur: mobil klavyelerde event.key güvenilir değildir.
      const isTyped = typeof data === "string" && inputType !== "insertFromPaste" && inputType !== "insertFromDrop";
      if (!isTyped || splitTags(data, delimiter.value).length === 1) {
        changeText(next);
        return;
      }

      const parts = splitTags(next, delimiter.value);
      const rest = parts.pop() ?? "";
      const rejected = add(parts);
      changeText(rejected.map((rejection) => rejection.value).join("") + rest);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;

      const { key } = event;
      const input = event.currentTarget as HTMLInputElement;
      const isCaretAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
      const hasModifier = event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;
      const active = activeIndex.value;

      if (key === "Enter") {
        if (active !== null) {
          event.preventDefault();
          startEditing(active);
        } else if (!isLocked.value && text.value.trim()) {
          // Boş metinde Enter engellenmez; form her zamanki gibi gönderilir.
          event.preventDefault();
          addText();
        }
        return;
      }

      if (key === "Escape" && active !== null) {
        event.preventDefault();
        event.stopPropagation();
        highlightWithAnnouncement(null);
        return;
      }

      if (hasModifier) return;

      if (key === "Backspace" || key === "Delete") {
        if (isLocked.value) return;

        if (active !== null) {
          event.preventDefault();
          remove(active, key);
        } else if (key === "Backspace" && text.value === "" && tags.value.length > 0 && !event.repeat) {
          // Basılı tutulan Backspace metni bitirince etiketleri silmeye devam etmesin.
          event.preventDefault();
          remove(tags.value.length - 1);
        }
        return;
      }

      if (!isCaretAtStart) return;
      const next = moveHighlight(key, active, tags.value.length);
      if (next === undefined) return;
      event.preventDefault();
      highlightWithAnnouncement(next);
    };

    const handlePaste = (event: ClipboardEvent) => {
      if (event.defaultPrevented || isLocked.value || props.config?.paste === false) return;

      // Ayırıcı içermeyen metin olağan biçimde alana yapışır.
      const parts = splitTags(event.clipboardData?.getData("text") ?? "", delimiter.value);
      if (parts.length === 1) return;

      event.preventDefault();
      highlight(null);
      add(parts);
    };

    const handleBlur = (event: FocusEvent) => {
      // Odak bileşenin içinde kaldıysa ya da yalnızca pencere değiştiyse alandan çıkılmamıştır.
      if (_root.value?.contains(event.relatedTarget as Node | null)) return;
      if (document.activeElement === event.currentTarget) return;

      highlight(null);
      if (isLocked.value || !text.value) return;
      if (props.config?.blur === "add") addText();
      else if (props.config?.blur === "clear") changeText("");
    };

    const handleFieldMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (props.disabled || target.closest("input")) return;

      // Etikete ya da boşluğa basmak odağı metin alanından almaz (aksi halde blur davranışı tetiklenirdi).
      event.preventDefault();
      if (!target.closest("button")) _input.value?.focus();
    };

    const handleReset = () => {
      innerTags.value = _initial.tags;
      innerText.value = _initial.text;
      highlighted.value = null;
    };

    const renderTag = (item: string, index: number, key: string) => {
      const { tag } = props;
      const current = editing.value;

      if (current?.index === index)
        return (
          <li key={key}>
            <input
              ref={_editInput}
              class="edit"
              value={current.text}
              size={Math.max(current.text.length, 1)}
              maxlength={props.maxlength}
              autocomplete="off"
              aria-label={t("Input.Tags.Edit", item)}
              aria-invalid={current.invalid || undefined}
              onInput={(event: Event) => handleEditInput(index, event)}
              onKeydown={handleEditKeyDown}
              onBlur={() => commitEditing(false)}
            />
          </li>
        );

      const appearance = typeof tag === "function" ? tag(item, index) : tag;

      return (
        <li
          key={key}
          class={activeIndex.value === index ? "highlighted" : undefined}
          onClick={props.disabled ? undefined : () => highlightWithAnnouncement(index)}
          onDblclick={() => startEditing(index)}
        >
          <Chip
            variant={appearance?.variant ?? "outlined"}
            color={appearance?.color ?? "primary"}
            size={appearance?.size ?? props.size}
            border={appearance?.border ?? { radius: "full" }}
            icon={appearance?.icon}
            text={item}
            // Sekme sırasını uzatmaz; klavyede silme ok tuşları ve Backspace/Delete ile yapılır.
            config={{ delete: { label: t("Input.Tags.Delete", item), tabIndex: -1 } }}
            onDelete={isLocked.value ? undefined : () => remove(index)}
          />
        </li>
      );
    };

    // effects
    // Düzenleme açılınca alan odaklanır ve metni seçilir
    watch(
      () => editing.value?.index,
      (index) => {
        if (index === undefined) return;
        _editInput.value?.focus();
        _editInput.value?.select();
      },
      { flush: "post" },
    );

    // required: yazılıp eklenmemiş metin, etiket yokken formun gönderilmesine yetmez
    watch([_input, requiredMessage], ([input, message]) => input?.setCustomValidity(message), { flush: "post" });

    // Form sıfırlanınca uncontrolled değerler başlangıca döner
    let _form: HTMLFormElement | null = null;
    watch(
      _input,
      (input) => {
        if (!input) return;
        _form = input.form;
        _form?.addEventListener("reset", handleReset);
      },
      { flush: "post" },
    );
    onBeforeUnmount(() => _form?.removeEventListener("reset", handleReset));

    return () => {
      // variables
      const { label, placeholder, validation, max, config, name, disabled } = props;
      const { class: className, style, ...attributes } = attrs;
      const inputId = props.id ?? generatedId;
      const errorId = `${inputId}-error`;
      const keys = getTagKeys(tags.value);
      const count = tags.value.length;
      const isRequired = Boolean(props.required) || Boolean(validation);
      const isInvalid = Boolean(validation?.text) || (max !== undefined && count > max);
      const isFull = max !== undefined && !config?.overflow && count >= max;
      // label yoksa placeholder, alan doluyken çerçevenin üstüne çıkan etikettir (Input ile aynı).
      const isFloated = !label && Boolean(placeholder) && (count > 0 || text.value.length > 0);
      const hasClear = config?.clear !== false && !isLocked.value && count > 0;
      const describedBy = [attributes["aria-describedby"], validation?.text ? errorId : undefined]
        .filter(Boolean)
        .join(" ");
      const requiredMark = isRequired ? (
        <span class="required" aria-hidden="true">
          {" *"}
        </span>
      ) : null;

      let inputPlaceholder: string | undefined;
      if (label) inputPlaceholder = isFull ? undefined : placeholder;
      else if (placeholder && count === 0) inputPlaceholder = `${placeholder}${isRequired ? " *" : ""}`;

      // refs
      const _tagsClassName = [
        "har-input-tags",
        ...Utils.GetClassName(props.variant, undefined, isInvalid ? "red" : props.color, props.border, props.size),
        disabled ? "disabled" : undefined,
        props.readonly ? "read-only" : undefined,
        className,
      ];

      return (
        <div ref={_root} class={_tagsClassName} style={style as StyleValue}>
          {label ? (
            <label class="label" for={inputId}>
              {label}
              {requiredMark}
            </label>
          ) : null}

          <div class="field" onMousedown={handleFieldMouseDown}>
            {isFloated ? (
              <label class="placeholder" for={inputId}>
                {placeholder}
                {requiredMark}
              </label>
            ) : null}

            <div class="items">
              {count > 0 ? (
                <ul class="tags" role="list" aria-label={label ?? placeholder ?? t("Input.Tags.Label")}>
                  {tags.value.map((item, index) => renderTag(item, index, keys[index]))}
                </ul>
              ) : null}

              <input
                {...mergeProps({ autocomplete: "off" }, attributes, {
                  onInput: handleInput,
                  onKeydown: handleKeyDown,
                  onPaste: handlePaste,
                  onBlur: handleBlur,
                  onMousedown: () => highlight(null),
                })}
                ref={_input}
                id={inputId}
                class="text"
                value={text.value}
                placeholder={inputPlaceholder}
                disabled={disabled}
                readonly={props.readonly}
                required={props.required && count === 0}
                aria-invalid={isInvalid || (attributes["aria-invalid"] as boolean | undefined)}
                aria-describedby={describedBy || undefined}
              />
            </div>

            {hasClear ? (
              <button type="button" class="clear" aria-label={t("Input.Tags.Clear")} onClick={handleClear}>
                <Icon icon="X" size={16} />
              </button>
            ) : null}
          </div>

          {/* Form gönderiminde her etiket aynı adla ayrı bir değerdir: formData.getAll(name) */}
          {name
            ? tags.value.map((item, index) => (
                <input
                  key={keys[index]}
                  type="hidden"
                  name={name}
                  value={item}
                  form={attributes.form as string | undefined}
                  disabled={disabled}
                />
              ))
            : null}

          <span class="sr-only" role="status">
            {announcement.value}
          </span>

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
    name: "Input.Tags",
    // class ve style köke, diğer nitelikler metin alanına gider
    inheritAttrs: false,
    props: {
      modelValue: null,
      defaultValue: null,
      inputValue: null,
      defaultInputValue: null,
      label: null,
      max: null,
      maxlength: null,
      sanitize: null,
      validate: null,
      tag: null,
      variant: { default: "outlined" },
      color: { default: "gray" },
      border: { default: () => ({ radius: "4" as const }) },
      size: { default: "md" },
      upperCase: Boolean,
      validation: null,
      config: null,
      id: null,
      name: null,
      placeholder: null,
      disabled: Boolean,
      readonly: Boolean,
      required: Boolean,
    },
    emits: {
      "update:modelValue": (_tags: string[]) => true,
      "update:inputValue": (_text: string) => true,
      reject: (_rejection: InputTagRejection) => true,
      highlight: (_tag: { index: number; value: string } | undefined) => true,
    },
  },
);

export default Tags;
