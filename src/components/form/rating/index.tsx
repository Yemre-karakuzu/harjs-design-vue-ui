import { computed, defineComponent, nextTick, ref, useId } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/form/rating/styles.css";
import { clampRating, getCount, getItemFill, getItemValues, getNextRating } from "./helpers";
import { Icon } from "../../icons";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IRatingLocale from "../../../libs/core/application/locales/rating/IRatingLocale";
import RatingTR from "../../../libs/core/application/locales/rating/tr";
import RatingEN from "../../../libs/core/application/locales/rating/en";

const Rating = defineComponent(
  (props: IProps, { attrs, emit }) => {
    // refs
    const _inputs = new Map<number, HTMLInputElement>();

    // states
    const uncontrolled = ref(props.defaultValue ?? 0);
    const hovered = ref<number | null>(null);

    // hooks
    const { t } = useTranslation<IRatingLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: RatingTR,
      en: RatingEN,
    });
    const id = useId();

    // variables
    const controlId = `${id}-control`;
    const labelId = `${id}-label`;
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;
    const count = computed(() => getCount(props.config?.count));
    const half = computed(() => props.config?.half ?? false);
    const clear = computed(() => props.config?.clear ?? false);
    const current = computed(() => clampRating(props.modelValue ?? uncontrolled.value, count.value));
    const displayed = computed(() =>
      !props.disabled && !props.readOnly && hovered.value !== null
        ? clampRating(hovered.value, count.value)
        : current.value,
    );

    // methods
    const getValueText = (rating: number) =>
      props.config?.texts?.value?.(rating, count.value) ??
      t("Rating.Value", rating.toLocaleString(props.config?.locale ?? "tr", { maximumFractionDigits: 2 }), count.value);

    const renderIcon = (item: number) => {
      const icon = props.config?.icon;
      if (icon === undefined) return <Icon icon="Star-Fill" />;
      return typeof icon === "function" ? icon(item) : icon;
    };

    const handleHover = (next: number | null) => {
      if (next === hovered.value) return;
      hovered.value = next;
      emit("hoverChange", next);
    };

    // Üst bileşen yeni değeri kabul etmezse tarayıcının işaretlediği radio geri alınır
    const syncInputs = () =>
      nextTick(() =>
        _inputs.forEach((input, option) => {
          input.checked = option === current.value;
        }),
      );

    const handleSelect = (next: number) => {
      if (next === current.value) return;
      if (props.modelValue === undefined) uncontrolled.value = next;
      emit("update:modelValue", next);
      syncInputs();
    };

    // Seçili radio'ya tıklamak change üretmez; temizleme bu yüzden click ile yakalanır.
    const handleClick = (option: number) => {
      if (!clear.value || option !== current.value) return;
      // Fare hâlâ üstündeyken önizleme, temizlenen puanı dolu göstermesin
      handleHover(null);
      handleSelect(0);
    };

    // Native radio okları sondan başa sarar ve tarayıcıya göre değişir; puanda sınırda durması gerekir.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      const rtl = getComputedStyle(event.currentTarget as HTMLInputElement).direction === "rtl";
      const next = getNextRating(current.value, event.key, {
        count: count.value,
        half: half.value,
        clear: clear.value,
        rtl,
      });
      if (next === undefined) return;

      event.preventDefault();
      handleHover(null);
      handleSelect(next);
      // 0 değerinin radio'su yoktur, odak ilk seçenekte kalır
      _inputs.get(next || getItemValues(1, half.value)[0])?.focus();
    };

    const renderInput = (option: number) => (
      <input
        key={option}
        ref={(element) => {
          if (element) _inputs.set(option, element as HTMLInputElement);
          else _inputs.delete(option);
        }}
        type="radio"
        name={props.name ?? id}
        value={option}
        checked={option === current.value}
        disabled={props.disabled}
        required={props.required}
        aria-label={getValueText(option)}
        onChange={() => handleSelect(option)}
        onClick={() => handleClick(option)}
        onKeydown={handleKeyDown}
        // Dokunmada önizleme parmak kalkınca takılı kalır; yalnız fare ve kalemde gösterilir
        onPointerenter={(event: PointerEvent) => {
          if (event.pointerType !== "touch") handleHover(option);
        }}
      />
    );

    const renderItem = (item: number) => {
      const fill = getItemFill(item, displayed.value, props.config?.highlight ?? "fill");

      return (
        <span key={item} class={["item", half.value ? "is-half" : undefined]}>
          {fill < 100 ? (
            <span key="empty" class="shape" aria-hidden="true">
              {renderIcon(item)}
            </span>
          ) : null}
          {fill > 0 ? (
            <span
              key="filled"
              class={["shape", "is-filled", fill < 100 ? "is-partial" : undefined]}
              aria-hidden="true"
              style={fill < 100 ? { "--_rating-fill": `${fill}%` } : undefined}
            >
              {renderIcon(item)}
            </span>
          ) : null}
          {props.readOnly ? null : getItemValues(item, half.value).map(renderInput)}
        </span>
      );
    };

    return () => {
      // variables
      const { label, description, validation, name, readOnly, disabled } = props;
      const {
        class: className,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        ...attributes
      } = attrs as Record<string, string | undefined>;
      const items = Array.from({ length: count.value }, (_, index) => index + 1);
      const labelledBy = ariaLabelledBy ?? (label && !ariaLabel ? labelId : undefined);
      const describedBy =
        [ariaDescribedBy, description ? descriptionId : undefined, validation?.text ? errorId : undefined]
          .filter(Boolean)
          .join(" ") || undefined;

      // refs
      const _ratingClassName = [
        "har-rating",
        ...Utils.GetClassName(undefined, undefined, validation?.text ? "red" : props.color, undefined, props.size),
        disabled ? "is-disabled" : undefined,
        props.config?.icon !== undefined ? "has-custom-icon" : undefined,
        className,
      ];

      return (
        <div {...attributes} class={_ratingClassName}>
          {label ? (
            <span id={labelId} class="label">
              {label}
            </span>
          ) : null}

          {readOnly ? (
            <div
              key="read-only"
              id={controlId}
              class="control"
              role="img"
              aria-label={ariaLabel ? `${ariaLabel}: ${getValueText(current.value)}` : getValueText(current.value)}
              aria-labelledby={labelledBy ? `${labelledBy} ${controlId}` : undefined}
              aria-describedby={describedBy}
            >
              {items.map(renderItem)}
            </div>
          ) : (
            <div
              key="interactive"
              id={controlId}
              class="control"
              role="radiogroup"
              aria-label={ariaLabel ?? (labelledBy ? undefined : t("Rating.Label"))}
              aria-labelledby={labelledBy}
              aria-describedby={describedBy}
              aria-required={props.required || undefined}
              aria-invalid={validation?.text ? true : undefined}
              aria-disabled={disabled || undefined}
              onPointerleave={() => handleHover(null)}
            >
              {items.map(renderItem)}
            </div>
          )}

          {/* Salt okunur native alanlar gibi değeri formla birlikte gönderilir */}
          {readOnly && name ? <input type="hidden" name={name} value={current.value} disabled={disabled} /> : null}

          {description ? (
            <span id={descriptionId} class="description">
              {description}
            </span>
          ) : null}

          {validation?.text ? (
            <div id={errorId} class="har-validation-text">
              {validation.text}
            </div>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Rating",
    // aria-* nitelikleri kök yerine radio grubuna gider
    inheritAttrs: false,
    props: {
      modelValue: null,
      defaultValue: null,
      label: null,
      description: null,
      color: { default: "primary" },
      size: { default: "md" },
      disabled: Boolean,
      readOnly: Boolean,
      required: Boolean,
      name: null,
      validation: null,
      config: null,
    },
    emits: {
      "update:modelValue": (_value: number) => true,
      hoverChange: (_value: number | null) => true,
    },
  },
);

export default Rating;
