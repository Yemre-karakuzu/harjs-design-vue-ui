import { computed, defineComponent, ref, shallowRef, useId } from "vue";
import type { AriaAttributes, ComponentPublicInstance, CSSProperties, PropType } from "vue";
import type Props from "./Props";
import "../../../assets/css/components/form/slider/styles.css";
import Thumb from "./Thumb";
import {
  findThumb,
  fromPercent,
  getKeyTarget,
  getRange,
  moveThumb,
  normalizeValues,
  pickStacked,
  resolveScale,
  toPercent,
} from "./helpers";
import type { SliderCollision } from "./helpers";
import Utils from "../../../libs/infrastructure/shared/Utils";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ISliderLocale from "../../../libs/core/application/locales/slider/ISliderLocale";
import SliderTR from "../../../libs/core/application/locales/slider/tr";
import SliderEN from "../../../libs/core/application/locales/slider/en";

interface IDrag {
  pointerId: number;
  index: number;
  /** İşaretçinin tuttuğu nokta ile tutamağın merkezi arasındaki fark (yüzde). */
  offset: number;
  values: number[];
  moved: boolean;
}

const isSame = (first: number[], second: number[]) => first.every((item, index) => item === second[index]);

const Slider = defineComponent(
  (props: Props, { attrs, emit }) => {
    // refs
    const _rail = ref<HTMLDivElement | null>(null);
    const _thumbs: (HTMLElement | null)[] = [];
    let _drag: IDrag | null = null;

    // states
    const uncontrolled = shallowRef<number | number[] | undefined>(props.defaultValue);
    const activeIndex = ref<number | null>(null);
    const focusedIndex = ref<number | null>(null);

    // hooks
    const { t } = useTranslation<ISliderLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: SliderTR,
      en: SliderEN,
    });
    const id = useId();

    // variables
    const labelId = `${id}-label`;
    const validationId = `${id}-validation`;
    const horizontal = computed(() => props.orientation !== "vertical");
    const interactive = computed(() => !props.disabled && !props.readOnly);
    const scale = computed(() => resolveScale(props.config?.min, props.config?.max, props.config?.step));
    const values = computed(() => {
      const { min, max } = scale.value;
      const current = props.modelValue ?? uncontrolled.value ?? (props.multiple ? [min, max] : min);
      return normalizeValues(Array.isArray(current) ? current : [current], scale.value);
    });

    // methods
    const format = (item: number) =>
      props.config?.format?.(item) ??
      new Intl.NumberFormat(props.config?.locale ?? "tr", { maximumFractionDigits: 20 }).format(item);

    const toModel = (next: number[]) => (props.multiple ? next : next[0]);

    const emitChange = (next: number[]) => {
      if (props.modelValue === undefined) uncontrolled.value = toModel(next);
      emit("update:modelValue", toModel(next));
    };

    const emitChangeEnd = (next: number[]) => emit("changeEnd", toModel(next));

    const move = (from: number[], index: number, target: number, collision: SliderCollision) =>
      moveThumb(from, index, target, {
        ...scale.value,
        gap: Math.max(0, props.config?.thumb?.minSteps ?? 0) * scale.value.step,
        collision,
      });

    const isRtl = () => horizontal.value && !!_rail.value && getComputedStyle(_rail.value).direction === "rtl";

    /** İşaretçinin ray üzerindeki yeri (yüzde); ray gizliyse ölçü yoktur. */
    const getPointerPercent = (event: PointerEvent): number | undefined => {
      const rect = _rail.value?.getBoundingClientRect();
      if (!rect || (horizontal.value ? rect.width : rect.height) <= 0) return undefined;
      if (!horizontal.value) return ((rect.bottom - event.clientY) / rect.height) * 100;

      const percent = ((event.clientX - rect.left) / rect.width) * 100;
      return isRtl() ? 100 - percent : percent;
    };

    const dragTo = (drag: IDrag, percent: number) => {
      const target = fromPercent(percent - drag.offset, scale.value);
      const index = drag.moved ? drag.index : pickStacked(drag.values, drag.index, target);
      const next = move(drag.values, index, target, props.config?.thumb?.collision ?? "none");
      if (isSame(next.values, drag.values)) return;

      // Yer değiştiren ya da yığından seçilen tutamak odağı da alır; klavye aynı tutamaktan devam eder
      if (next.index !== drag.index) {
        _thumbs[next.index]?.focus({ preventScroll: true });
        activeIndex.value = next.index;
      }
      drag.index = next.index;
      drag.values = next.values;
      drag.moved = true;
      emitChange(next.values);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || _drag || !interactive.value || values.value.length === 0) return;

      const percent = getPointerPercent(event);
      if (percent === undefined) return;

      const grabbed = _thumbs.findIndex((element) => element?.contains(event.target as Node));
      const index = grabbed >= 0 ? grabbed : findThumb(values.value, fromPercent(percent, scale.value));
      // İşaretçi rayın dışına çıksa da olaylar buraya gelmeye devam eder
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      _thumbs[index]?.focus({ preventScroll: true });
      _drag = {
        pointerId: event.pointerId,
        index,
        offset: grabbed >= 0 ? percent - toPercent(values.value[index], scale.value) : 0,
        values: values.value,
        moved: false,
      };
      activeIndex.value = index;
      if (grabbed < 0) dragTo(_drag, percent);
    };

    const handlePointerMove = (event: PointerEvent) => {
      // Sürüklerken değer sayısı değişirse ya da slider kapatılırsa başlangıç durumu geçersiz kalır
      if (_drag?.pointerId !== event.pointerId || !interactive.value) return;
      if (_drag.values.length !== values.value.length) return;

      const percent = getPointerPercent(event);
      if (percent !== undefined) dragTo(_drag, percent);
    };

    const handlePointerEnd = (event: PointerEvent) => {
      const drag = _drag;
      if (drag?.pointerId !== event.pointerId) return;

      _drag = null;
      activeIndex.value = null;
      if (drag.moved) emitChangeEnd(drag.values);
    };

    const handleKeyDown = (event: KeyboardEvent, index: number) => {
      if (event.altKey || event.ctrlKey || event.metaKey || _drag || !interactive.value) return;

      const target = getKeyTarget(event.key, event.shiftKey, values.value[index], scale.value, {
        largeStep: props.config?.largeStep,
        rtl: isRtl(),
      });
      if (target === undefined) return;

      event.preventDefault();
      focusedIndex.value = index;
      const next = move(values.value, index, target, "none").values;
      if (isSame(next, values.value)) return;

      emitChange(next);
      emitChangeEnd(next);
    };

    const handleFocus = (event: FocusEvent, index: number) => {
      // Fareyle gelen odakta değer balonu bırakınca açık kalmasın
      if ((event.currentTarget as HTMLElement).matches(":focus-visible")) focusedIndex.value = index;
    };

    const setThumb = (instance: Element | ComponentPublicInstance | null, index: number) => {
      _thumbs[index] = (instance as ComponentPublicInstance | null)?.$el ?? null;
    };

    const getOffset = (start: number): CSSProperties =>
      horizontal.value ? { insetInlineStart: `${start}%` } : { insetBlockEnd: `${start}%` };

    const getThumbText = (index: number): string => {
      const text = props.config?.texts?.thumb;
      if (typeof text === "function") return text(index);
      if (text) return text;
      if (values.value.length === 1) return t("Slider.Value");
      if (values.value.length === 2) return t(index === 0 ? "Slider.Minimum" : "Slider.Maximum");
      return t("Slider.Thumb", index + 1);
    };

    const getThumbName = (index: number, ariaLabel?: string, labelledBy?: string): AriaAttributes => {
      const own = `${id}-thumb-${index}`;
      if (props.multiple) {
        return {
          "aria-label": getThumbText(index),
          "aria-labelledby": labelledBy ? `${labelledBy} ${own}` : undefined,
        };
      }
      if (labelledBy) return { "aria-labelledby": labelledBy };
      return { "aria-label": ariaLabel ?? getThumbText(index) };
    };

    return () => {
      // variables
      const { label, validation, config, name, disabled, readOnly, multiple, orientation } = props;
      const {
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        "aria-describedby": ariaDescribedby,
        ...attributes
      } = attrs as AriaAttributes & Record<string, unknown>;
      const thumb = config?.thumb;
      const items = values.value;
      const range = getRange(items, config?.origin ?? "start", scale.value);
      const marks = (config?.marks ?? [])
        .map((mark) => (typeof mark === "number" ? { value: mark, label: undefined } : mark))
        .filter((mark) => mark.value >= scale.value.min && mark.value <= scale.value.max);
      const labelledBy = ariaLabelledby ?? (label ? labelId : undefined);
      const describedBy =
        [ariaDescribedby, validation?.text ? validationId : undefined].filter(Boolean).join(" ") || undefined;
      // Birden fazla tutamak tek bir alanın parçalarıdır; grup adı köke, tutamağın kendi adı tutamağa yazılır
      const groupAttributes = multiple
        ? { role: "group", "aria-label": ariaLabel, "aria-labelledby": labelledBy }
        : undefined;

      // refs
      const _sliderClassName = [
        "har-slider",
        ...Utils.GetClassName(
          props.variant,
          undefined,
          validation?.text ? "red" : props.color,
          props.border,
          props.size,
        ),
        `is-${orientation}`,
        `is-${thumb?.alignment ?? "contain"}`,
        disabled ? "is-disabled" : undefined,
        readOnly ? "is-readonly" : undefined,
        activeIndex.value !== null ? "is-dragging" : undefined,
        attributes.class,
      ];

      return (
        <div {...attributes} {...groupAttributes} class={_sliderClassName}>
          {label || config?.showValue ? (
            <div class="header">
              {label ? (
                <span id={labelId} class="label" onClick={() => _thumbs[0]?.focus()}>
                  {label}
                </span>
              ) : null}
              {config?.showValue ? (
                <span class="value" aria-hidden="true">
                  {items.map(format).join(" – ")}
                </span>
              ) : null}
            </div>
          ) : null}

          <div class="body">
            <div
              class="control"
              // Raya basmak odağı tutamaktan almasın
              onMousedown={(event) => event.preventDefault()}
              onPointerdown={handlePointerDown}
              onPointermove={handlePointerMove}
              onLostpointercapture={handlePointerEnd}
            >
              <div class="track" />
              <div ref={_rail} class="rail">
                <div
                  class={[
                    "range",
                    range.start === 0 ? "at-start" : undefined,
                    range.end === 100 ? "at-end" : undefined,
                  ]}
                  style={
                    horizontal.value
                      ? { insetInlineStart: `${range.start}%`, insetInlineEnd: `${100 - range.end}%` }
                      : { insetBlockEnd: `${range.start}%`, insetBlockStart: `${100 - range.end}%` }
                  }
                />
                {marks.map((mark) => {
                  const percent = toPercent(mark.value, scale.value);
                  const filled = percent >= range.start && percent <= range.end;
                  return (
                    <span
                      key={`mark-${mark.value}`}
                      class={filled ? "mark is-filled" : "mark"}
                      style={getOffset(percent)}
                      aria-hidden="true"
                    />
                  );
                })}
                {items.map((item, index) => (
                  <Thumb
                    // Tutamağın kimliği sırasıdır; değer sürüklerken değişir
                    key={`thumb-${index}`}
                    ref={(instance) => setThumb(instance, index)}
                    id={`${id}-thumb-${index}`}
                    active={activeIndex.value === index}
                    icon={typeof thumb?.icon === "function" ? thumb.icon(index) : thumb?.icon}
                    tooltip={
                      thumb?.tooltip
                        ? {
                            text: format(item),
                            open:
                              activeIndex.value === null ? focusedIndex.value === index : activeIndex.value === index,
                            side: horizontal.value ? "top" : "right",
                          }
                        : undefined
                    }
                    style={getOffset(toPercent(item, scale.value))}
                    tabindex={disabled ? undefined : 0}
                    {...getThumbName(index, ariaLabel, labelledBy)}
                    aria-describedby={describedBy}
                    aria-orientation={orientation}
                    aria-valuenow={item}
                    aria-valuetext={format(item)}
                    aria-valuemin={index > 0 ? items[index - 1] : scale.value.min}
                    aria-valuemax={index < items.length - 1 ? items[index + 1] : scale.value.max}
                    aria-disabled={disabled || undefined}
                    aria-readonly={readOnly || undefined}
                    aria-invalid={validation?.text ? true : undefined}
                    onKeydown={(event: KeyboardEvent) => handleKeyDown(event, index)}
                    onFocus={(event: FocusEvent) => handleFocus(event, index)}
                    onBlur={() => {
                      focusedIndex.value = null;
                    }}
                  />
                ))}
              </div>
            </div>

            {marks.some((mark) => mark.label !== undefined) ? (
              <div class="marks" aria-hidden="true">
                <div class="labels">
                  {marks.map((mark) =>
                    mark.label !== undefined ? (
                      <span key={mark.value} class="mark-label" style={getOffset(toPercent(mark.value, scale.value))}>
                        <span>{mark.label}</span>
                      </span>
                    ) : null,
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {name && !disabled
            ? items.map((item, index) => <input key={index} type="hidden" name={name} value={item} />)
            : null}

          {validation?.text ? (
            <div id={validationId} class="har-validation-text">
              {validation.text}
            </div>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Slider",
    inheritAttrs: false,
    props: {
      // Birleşim tipinin iki kolu tek bir prop tipine inmediği için Boolean daraltılarak yazılır
      multiple: Boolean as unknown as PropType<undefined>,
      modelValue: null,
      defaultValue: null,
      label: null,
      variant: { default: "outlined" },
      color: { default: "primary" },
      border: { default: () => ({ radius: "full" as const }) },
      size: { default: "md" },
      orientation: { default: "horizontal" },
      disabled: Boolean,
      readOnly: Boolean,
      validation: null,
      name: null,
      config: null,
    },
    emits: {
      "update:modelValue": (_value: number | number[]) => true,
      changeEnd: (_value: number | number[]) => true,
    },
  },
);

export default Slider;
