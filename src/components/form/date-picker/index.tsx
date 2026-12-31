import { Teleport, computed, defineComponent, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import type { PropType, StyleValue, VNode } from "vue";
import type Props from "./Props";
import "../../../assets/css/components/form/date-picker/styles.css";
import Input from "../input/Input";
import { InputIcon } from "../input/parts";
import type { IInputExposed } from "../input/IProps";
import Button from "../button";
import Alert from "../../feedback/alert";
import Tooltip from "../../feedback/tooltip";
import Flex from "../../layout/grid-system/flex/Flex";
import { Icon } from "../../icons";
import type { Icons } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import useValidationScroll from "../../../libs/core/application/hooks/useValidationScroll";
import type IDatePickerLocale from "../../../libs/core/application/locales/date-picker/IDatePickerLocale";
import DatePickerTR from "../../../libs/core/application/locales/date-picker/tr";
import DatePickerEN from "../../../libs/core/application/locales/date-picker/en";
import Utils from "../../../libs/infrastructure/shared/Utils";
import DATE from "./DATE";
import {
  NATIVE_DATE_PICKER_QUERY,
  clampCalendarPosition,
  clampMoment,
  dayTimestamp,
  emptyMoment,
  formatMoment,
  getEndTimeMinConstraint,
  isDayBefore,
  isIncompleteYear,
  parseMoment,
  shortcutRange,
  shouldDisableEndHour,
  shouldDisableEndMinute,
  shouldUseNativeDatePicker,
  toCalendarDay,
  toMoment,
} from "./helpers";
import type { Moment, MomentMode, Shortcut } from "./helpers";

type Field = "start" | "end";

// Açılır panel ile input arasındaki boşluk (px): --space-4.
const POPUP_GAP = 4;
// Saat listelerinin üst fade yüksekliği (px): --space-24. Seçili saat bu alanın altına kaydırılır.
const CLOCK_FADE = 24;

const WEEKDAYS: (keyof IDatePickerLocale)[] = [
  "DatePicker.Mon",
  "DatePicker.Tue",
  "DatePicker.Wed",
  "DatePicker.Thu",
  "DatePicker.Fri",
  "DatePicker.Sat",
  "DatePicker.Sun",
];

const MONTHS: (keyof IDatePickerLocale)[] = [
  "DatePicker.January",
  "DatePicker.February",
  "DatePicker.March",
  "DatePicker.April",
  "DatePicker.May",
  "DatePicker.June",
  "DatePicker.July",
  "DatePicker.August",
  "DatePicker.September",
  "DatePicker.October",
  "DatePicker.November",
  "DatePicker.December",
];

// `range` olanlar yalnızca aralık seçiminde gösterilir
const SHORTCUTS: { key: Shortcut; label: keyof IDatePickerLocale; range?: boolean }[] = [
  { key: "today", label: "DatePicker.Shortcuts.Today" },
  { key: "yesterday", label: "DatePicker.Shortcuts.Yesterday" },
  { key: "last7days", label: "DatePicker.Shortcuts.Last7Days", range: true },
  { key: "last30days", label: "DatePicker.Shortcuts.Last30Days", range: true },
  { key: "thisWeek", label: "DatePicker.Shortcuts.ThisWeek", range: true },
  { key: "thisMonth", label: "DatePicker.Shortcuts.ThisMonth", range: true },
  { key: "lastMonth", label: "DatePicker.Shortcuts.LastMonth", range: true },
  { key: "thisYear", label: "DatePicker.Shortcuts.ThisYear", range: true },
];

const DatePicker = defineComponent(
  (props: Props, { attrs, emit, expose }) => {
    // variables
    const mode = computed<MomentMode>(() => ({
      isOnlyClock: Boolean(props.config?.isOnlyClock),
      isClock: Boolean(props.config?.isClock) || Boolean(props.config?.isOnlyClock),
    }));
    const values = computed(() => {
      const value = props.modelValue;
      return typeof value === "object" && value !== null
        ? { start: value.start ?? "", end: value.end ?? "" }
        : { start: value ?? "", end: "" };
    });

    // refs
    const _datePicker = ref<HTMLDivElement | null>(null);
    const _calendar = ref<HTMLDivElement | null>(null);
    const _clock = ref<HTMLDivElement | null>(null);
    const _placeholder = ref<HTMLLabelElement | null>(null);
    const _calendarHeader = ref<HTMLDivElement | null>(null);
    const _calendarFooter = ref<HTMLDivElement | null>(null);
    const _clockHeader = ref<HTMLDivElement | null>(null);
    const _clockFooter = ref<HTMLDivElement | null>(null);
    const _beginDate = ref<IInputExposed | null>(null);
    const _endDate = ref<IInputExposed | null>(null);
    const _hoursList = ref<HTMLUListElement | null>(null);
    const _minutesList = ref<HTMLUListElement | null>(null);

    // states
    const open = ref(false);
    // Sunucuda bilinemez; mount sonrasında tarayıcıya göre belirlenir
    const isNative = ref(false);
    const start = shallowRef<Moment>(parseMoment(values.value.start, mode.value) ?? emptyMoment());
    const end = shallowRef<Moment>(parseMoment(values.value.end, mode.value) ?? emptyMoment());
    // Elle yazılırken yılı henüz tamamlanmamış değer
    const draft = shallowRef<{ field: Field; value: string } | null>(null);
    const activeField = ref<Field>("start");
    // Takvimin gösterdiği yıl ve ay; seçimden bağımsız gezinir
    const view = shallowRef({ year: start.value.year, month: start.value.month });
    const placeholderWidth = ref(0);

    // hooks
    const generatedId = useId();
    const { t } = useTranslation<IDatePickerLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: DatePickerTR,
      en: DatePickerEN,
    });
    useValidationScroll(_datePicker, () => props.validation);
    expose({ focus: () => _beginDate.value?.focus() });

    // variables
    const isEndActive = computed(() => Boolean(props.multiple) && activeField.value === "end");
    const activeMoment = computed(() => (isEndActive.value ? end : start));
    const minMoment = computed(() => (props.multiple ? null : parseMoment(String(props.min ?? ""), mode.value)));
    const inputType = computed(() =>
      mode.value.isOnlyClock ? "time" : mode.value.isClock ? "datetime-local" : "date",
    );
    // Bitiş alanı başlangıçtan, tekli alan `min` değerinden öncesini seçtirmez
    const lowerBound = computed(() => (props.multiple ? (isEndActive.value ? start.value : null) : minMoment.value));
    const timeBound = computed(() =>
      lowerBound.value
        ? getEndTimeMinConstraint({
            isOnlyClock: mode.value.isOnlyClock,
            startDay: toCalendarDay(lowerBound.value),
            endDay: toCalendarDay(activeMoment.value.value),
            startTime: lowerBound.value,
          })
        : null,
    );
    const isUnreadable = computed(
      () => Boolean(values.value.start) && parseMoment(values.value.start, mode.value) === null,
    );

    // methods
    const change = () => {
      const next = formatMoment(start.value, mode.value);
      emit(
        "update:modelValue",
        (props.multiple ? { start: next, end: formatMoment(end.value, mode.value) } : next) as never,
      );
    };

    const clampSelection = () => {
      if (props.multiple) end.value = clampMoment(end.value, start.value, mode.value);
      else start.value = clampMoment(start.value, minMoment.value, mode.value);
    };

    const showMonthOf = ({ year, month }: Moment) => {
      view.value = { year, month };
    };

    const moveView = (months: number) => {
      const date = new Date(view.value.year, view.value.month + months, 1);
      view.value = { year: date.getFullYear(), month: date.getMonth() };
    };

    const commit = (isClosing = true) => {
      if (!props.multiple && !mode.value.isOnlyClock && start.value.day === null) return;

      clampSelection();
      change();
      if (isClosing) open.value = false;
    };

    // Seçim dışarıdaki değerle farklıysa ona döner; aynıysa gün seçilmeden ayarlanan saat korunur
    const syncSelection = () => {
      (["start", "end"] as const).forEach((field) => {
        const moment = field === "start" ? start : end;
        const value = values.value[field];
        if (value === formatMoment(moment.value, mode.value)) return;
        moment.value = parseMoment(value, mode.value) ?? emptyMoment();
      });
    };

    const closeCalendar = () => {
      open.value = false;
      syncSelection();
    };

    const openCalendar = () => {
      if (isNative.value || props.disabled || props.readonly) return;
      open.value = true;
    };

    const applyShortcut = (shortcut: Shortcut) => {
      const range = shortcutRange(shortcut);

      start.value = toMoment(range.start);
      if (props.multiple) end.value = toMoment(range.end);
      else clampSelection();

      showMonthOf(start.value);
      change();
    };

    const handleNow = () => {
      activeMoment.value.value = toMoment(new Date());
      commit();
    };

    const handleClear = () => {
      start.value = emptyMoment();
      end.value = emptyMoment();
      showMonthOf(start.value);
      activeField.value = "start";
      open.value = false;
      emit("update:modelValue", (props.multiple ? { start: "", end: "" } : "") as never);
    };

    const handleDay = (day: number) => {
      const moment = activeMoment.value;
      moment.value = { ...moment.value, ...view.value, day };

      // Aralıkta başlangıçtan sonra bitişe geçilir; saat de seçilecekse panel açık kalır
      if (isEndActive.value) {
        commit(!mode.value.isClock);
        return;
      }
      commit(false);
      if (props.multiple) activeField.value = "end";
    };

    const handleTime = (time: Partial<Moment>) => {
      const moment = activeMoment.value;
      moment.value = { ...moment.value, ...time };
      commit(false);
    };

    const handleType = (value: string, field: Field) => {
      if (props.disabled) return;
      if (props.multiple) activeField.value = field;
      openCalendar();
      if (!value) return;

      // Tarayıcı yılın her hanesinde ara değer üretir (0002, 0020, 0202, 2025). Date.UTC 0-99 arasını
      // 1900'lere kaydırdığından yarım yıl dışarı bildirilmez, taslak olarak input'ta tutulur.
      if (!mode.value.isOnlyClock && isIncompleteYear(value)) {
        draft.value = { field, value };
        return;
      }
      draft.value = null;

      const parsed = parseMoment(value, mode.value);
      if (!parsed) return;

      const moment = field === "end" ? end : start;
      // Yalnız tarih yazılan alanda daha önce seçilmiş saat korunur
      moment.value = mode.value.isClock
        ? parsed
        : { ...parsed, hours: moment.value.hours, minutes: moment.value.minutes };
      clampSelection();
      showMonthOf(moment.value);
      change();
    };

    const handleInputClick = (event: MouseEvent, field: Field) => {
      if (props.multiple) activeField.value = field;
      if (isNative.value) return;

      event.preventDefault();
      openCalendar();
    };

    const handleInputKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") event.preventDefault();
      else if (event.code === "Enter" && !draft.value && !props.readonly) commit();
    };

    const handleClickOutside = (event: MouseEvent) => {
      const inside = [_calendar.value, _beginDate.value?.input, _endDate.value?.input];
      if (event.composedPath().some((target) => inside.includes(target as HTMLInputElement))) return;
      closeCalendar();
    };

    const handleKeys = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      closeCalendar();
    };

    const handlePosition = () => {
      const calendar = _calendar.value;
      const input = (isEndActive.value ? _endDate : _beginDate).value?.input;
      if (!calendar || !input) return;

      const inputRect = input.getBoundingClientRect();
      const calendarRect = calendar.getBoundingClientRect();

      // Sol: hızlı seçimler, sağ: saat (yalnız saat modunda yan panel yok)
      const shortcutRect = calendar.querySelector(".shortcut-buttons")?.getBoundingClientRect();
      const clockRect = mode.value.isOnlyClock ? undefined : _clock.value?.getBoundingClientRect();
      const leftOverhang = shortcutRect ? Math.max(0, calendarRect.left - shortcutRect.left) : 0;
      const rightOverhang = clockRect ? Math.max(0, clockRect.right - calendarRect.right) : 0;

      // Sol yarıda hızlı seçimlerin solu, sağ yarıda saatin (yoksa takvimin) sağı input'a hizalanır
      const left =
        inputRect.left > window.innerWidth / 2
          ? inputRect.right - calendarRect.width - rightOverhang
          : inputRect.left + leftOverhang;
      const top =
        inputRect.top > window.innerHeight / 2
          ? inputRect.top - calendarRect.height - POPUP_GAP
          : inputRect.bottom + POPUP_GAP;

      const clamped = clampCalendarPosition(
        left - leftOverhang + window.scrollX,
        top + window.scrollY,
        calendarRect.width + leftOverhang + rightOverhang,
        calendarRect.height,
        window.innerWidth,
        window.innerHeight,
        window.scrollX,
        window.scrollY,
      );

      calendar.style.visibility = "visible";
      calendar.style.opacity = "1";
      calendar.style.translate = "0 0";
      calendar.style.top = `${clamped.top}px`;
      calendar.style.left = `${clamped.left + leftOverhang}px`;
    };

    // Saat panelinin üst, alt ve toplam yüksekliği yanındaki takvimle eşitlenir
    const handleHeight = () => {
      if (mode.value.isOnlyClock || !_calendar.value || !_clock.value) return;

      _clock.value.style.maxHeight = `${_calendar.value.getBoundingClientRect().height}px`;
      if (_calendarHeader.value && _clockHeader.value)
        _clockHeader.value.style.minHeight = `${_calendarHeader.value.getBoundingClientRect().height}px`;
      if (_calendarFooter.value && _clockFooter.value)
        _clockFooter.value.style.minHeight = `${_calendarFooter.value.getBoundingClientRect().height}px`;
    };

    const scrollToSelectedTime = () => {
      [_hoursList.value, _minutesList.value].forEach((list) => {
        const item = list?.querySelector<HTMLLIElement>(".selection-time");
        if (list && item) list.scrollTo({ top: item.offsetTop - list.offsetTop - CLOCK_FADE, behavior: "smooth" });
      });
    };

    const getDayClassName = (day: number): string[] => {
      const cell = dayTimestamp({ ...view.value, day });
      const startDay = toCalendarDay(start.value);
      const endDay = props.multiple ? toCalendarDay(end.value) : null;
      const from = startDay ? dayTimestamp(startDay) : null;
      const to = endDay ? dayTimestamp(endDay) : null;

      if (cell === from || cell === to) {
        // Aralık varsa seçili günün yarısı bağlantı yüzeyidir
        if (from === null || to === null || from === to) return ["selection-day"];
        return ["selection-day", cell === Math.min(from, to) ? "range-start" : "range-end"];
      }
      if (from !== null && to !== null && cell > Math.min(from, to) && cell < Math.max(from, to))
        return ["in-range-day"];
      return [];
    };

    const renderDays = () => {
      // variables
      const { year, month } = view.value;
      const today = new Date();
      const minDay = lowerBound.value ? toCalendarDay(lowerBound.value) : null;
      const count = new Date(year, month + 1, 0).getDate();
      const leading = (new Date(year, month, 1).getDay() + 6) % 7;
      const trailing = (7 - ((leading + count) % 7)) % 7;

      return [
        ...Array.from({ length: leading }, (_, index) => <span key={`prev-${index}`} class="empty-day" />),
        ...Array.from({ length: count }, (_, index) => {
          const day = index + 1;
          const isDisabled = minDay !== null && isDayBefore({ year, month, day }, minDay);
          const isToday = year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
          const _dayClassName = isDisabled ? ["disabled-day"] : getDayClassName(day);

          return (
            <button
              key={`current-${day}`}
              type="button"
              class={[..._dayClassName, isToday ? "today-day" : undefined]}
              disabled={isDisabled}
              aria-pressed={_dayClassName.includes("selection-day")}
              aria-current={isToday ? "date" : undefined}
              onClick={() => handleDay(day)}
            >
              <span>{day}</span>
            </button>
          );
        }),
        ...Array.from({ length: trailing }, (_, index) => <span key={`next-${index}`} class="empty-day" />),
      ];
    };

    const renderTime = (value: number, selected: number, isDisabled: boolean, onSelect: () => void) => (
      <li
        key={value}
        class={{ "selection-time": value === selected, "disabled-time": isDisabled }}
        aria-disabled={isDisabled || undefined}
        onClick={isDisabled ? undefined : onSelect}
      >
        <span>
          <span>{String(value).padStart(2, "0")}</span>
        </span>
      </li>
    );

    const renderArrow = (icon: Icons, label: keyof IDatePickerLocale, months: number) => (
      <button type="button" aria-label={t(label)} onClick={() => moveView(months)}>
        <Icon icon={icon} size={16} fill="currentColor" />
      </button>
    );

    const renderOkay = () => (
      <Button variant="filled" color="primary" size="sm" onClick={() => commit()}>
        {() => t("DatePicker.Button.Okay")}
      </Button>
    );

    const renderCalendar = () => [
      props.config?.isShortcutButtons !== false ? (
        <div key="shortcuts" class="shortcut-buttons">
          <Flex flexDirection="column" justifyContent="space-between" alignItems="flex-start">
            {() =>
              SHORTCUTS.filter((shortcut) => props.multiple || !shortcut.range).map(({ key, label }) => (
                <Button key={key} variant="borderless" color="gray" onClick={() => applyShortcut(key)}>
                  {() => t(label)}
                </Button>
              ))
            }
          </Flex>
        </div>
      ) : null,

      <div key="header" ref={_calendarHeader} class="header">
        <div class="select-field">
          <div class="prev">
            {renderArrow("CaretDoubleLeft", "DatePicker.PrevYear", -12)}
            {renderArrow("CaretLeft", "DatePicker.PrevMonth", -1)}
          </div>

          <div class="selects" aria-live="polite">
            <div>
              <span>{t(MONTHS[view.value.month])}</span>
            </div>
            <div>
              <span>{view.value.year}</span>
            </div>
          </div>

          <div class="next">
            {renderArrow("CaretRight", "DatePicker.NextMonth", 1)}
            {renderArrow("CaretDoubleRight", "DatePicker.NextYear", 12)}
          </div>
        </div>
      </div>,

      <div key="content" class="content">
        {isUnreadable.value ? (
          <Alert status="warning">{() => t("DatePicker.Alert.1.Text")}</Alert>
        ) : (
          <div class="calendar">
            <div class="weekdays">
              {WEEKDAYS.map((weekday) => (
                <span key={weekday}>{t(weekday)}</span>
              ))}
            </div>
            <div class="days">{renderDays()}</div>
          </div>
        )}
      </div>,

      props.config?.isFooterButton !== false ? (
        <div key="footer" ref={_calendarFooter} class="footer">
          <Flex flexDirection="row" alignItems="center">
            {() => (
              <Button variant="borderless" color="red" size="sm" onClick={handleClear}>
                {() => t("DatePicker.Button.Clear")}
              </Button>
            )}
          </Flex>

          <div>{mode.value.isClock ? null : renderOkay()}</div>
        </div>
      ) : null,
    ];

    const renderClockButton = (
      label: keyof IDatePickerLocale,
      icon: VNode,
      color: "red" | "green" | undefined,
      onClick: () => void,
    ) => (
      <Tooltip text={t(label)}>
        {() => (
          <Button
            variant="borderless"
            color={color}
            shape="square"
            size="sm"
            icon={{ element: icon }}
            aria-label={t(label)}
            onClick={onClick}
          />
        )}
      </Tooltip>
    );

    const renderClock = () => {
      // variables
      const { hours, minutes } = activeMoment.value.value;
      const step = props.config?.step?.minutes || 1;

      return (
        <div ref={_clock} class="clock">
          <div ref={_clockHeader} class="header">
            {[hours, minutes].map((part) => String(part).padStart(2, "0")).join(" : ")}
          </div>

          <div class="content">
            <ul ref={_hoursList}>
              {Array.from({ length: 24 }, (_, hour) =>
                renderTime(hour, hours, shouldDisableEndHour(hour, timeBound.value), () => handleTime({ hours: hour })),
              )}
            </ul>
            <ul ref={_minutesList}>
              {Array.from({ length: Math.ceil(60 / step) }, (_, index) => index * step).map((minute) =>
                renderTime(minute, minutes, shouldDisableEndMinute(minute, hours, timeBound.value), () =>
                  handleTime({ minutes: minute }),
                ),
              )}
            </ul>
          </div>

          <div ref={_clockFooter} class="footer">
            {mode.value.isOnlyClock && props.config?.isFooterButton !== false ? (
              <Flex flexDirection="row" alignItems="center" justifyContent="space-between" gap="var(--space-4)">
                {() => [
                  renderClockButton(
                    "DatePicker.Button.Clear",
                    <Icon icon="Trash-Fill" fill="currentColor" size={14} />,
                    "red",
                    handleClear,
                  ),
                  renderClockButton("DatePicker.Button.Now", <Icon icon="Clock" size={14} />, undefined, handleNow),
                  renderClockButton(
                    "DatePicker.Button.Okay",
                    <Icon icon="CheckAll" fill="currentColor" size={14} />,
                    "green",
                    () => commit(),
                  ),
                ]}
              </Flex>
            ) : (
              renderOkay()
            )}
          </div>
        </div>
      );
    };

    // Dokunmatik cihazda tarayıcının kendi alanı kısa biçimli metnin altında durur
    const withNativeDisplay = (raw: string, input: VNode) => {
      if (!isNative.value) return input;

      const { isClock, isOnlyClock } = mode.value;
      const formatted = DATE.FormatDisplay(raw, isClock, isOnlyClock);

      return (
        <div class="native-field">
          <span class={["native-display", formatted ? undefined : "placeholder"]}>
            {formatted || DATE.DisplayPlaceholder(isClock, isOnlyClock)}
          </span>
          {input}
        </div>
      );
    };

    const toInputValue = (value: string) =>
      value ? DATE.ParseValue(value, mode.value.isClock, mode.value.isOnlyClock) : undefined;

    const getInputProps = (field: Field) => ({
      type: inputType.value,
      size: props.size,
      disabled: props.disabled,
      readonly: props.readonly,
      autocomplete: "off",
      modelValue: draft.value?.field === field ? draft.value.value : (toInputValue(values.value[field]) ?? ""),
      "onUpdate:modelValue": (value: string) => handleType(value, field),
      onKeydown: handleInputKeyDown,
      onClick: (event: MouseEvent) => handleInputClick(event, field),
      onFocusout: () => {
        draft.value = null;
      },
    });

    const renderRange = () => {
      // variables
      const { class: className, style, ...attributes } = attrs;
      const { start: startValue, end: endValue } = values.value;

      // refs
      const _inputsFieldClassName = [
        "inputs-field",
        ...Utils.GetClassName(
          props.variant,
          undefined,
          props.validation?.text ? "red" : props.disabled ? "gray" : props.color,
          props.border,
          props.size,
        ),
        className,
        props.disabled ? "disabled" : undefined,
      ];

      return (
        <div
          {...attributes}
          class={_inputsFieldClassName}
          style={style as StyleValue}
          role={props.label ? "group" : undefined}
          aria-labelledby={props.label ? `${generatedId}-label` : undefined}
        >
          <Flex flexDirection={props.direction || "row"} alignItems="center" width="100%" gap="var(--space-8)">
            {() => [
              withNativeDisplay(
                startValue,
                <Input
                  {...getInputProps("start")}
                  ref={_beginDate}
                  id={`${generatedId}-start`}
                  variant="borderless"
                  color={props.color}
                  style={{ padding: "0" }}
                />,
              ),
              props.direction === "row" ? <Icon icon="ArrowRight" size={16} /> : null,
              withNativeDisplay(
                endValue,
                <Input
                  {...getInputProps("end")}
                  ref={_endDate}
                  variant="borderless"
                  color={props.color}
                  style={{ padding: "0" }}
                  min={toInputValue(startValue)}
                />,
              ),
            ]}
          </Flex>
        </div>
      );
    };

    const renderSingle = () =>
      withNativeDisplay(
        values.value.start,
        <Input
          {...attrs}
          {...getInputProps("start")}
          ref={_beginDate}
          id={(attrs.id as string | undefined) ?? `${generatedId}-start`}
          variant={props.variant}
          color={props.validation?.text ? "red" : props.color}
          border={props.border}
          placeholder={props.label ? undefined : props.placeholder}
          min={toInputValue(String(props.min ?? ""))}
        >
          {/* İkon dekoratiftir; paneli alanın kendisi açar */}
          {() => (
            <InputIcon position="end" aria-hidden>
              {() => <Icon icon={mode.value.isOnlyClock ? "Clock" : "Calendar"} size={20} />}
            </InputIcon>
          )}
        </Input>,
      );

    // effects
    watch(values, syncSelection);

    // Değer `min` sınırının altında kalırsa sınıra çekilir ve dışarı bildirilir
    const applyMin = () => {
      const current = parseMoment(values.value.start, mode.value);
      if (props.multiple || !minMoment.value || !current) return;

      const clamped = clampMoment(current, minMoment.value, mode.value);
      if (clamped === current) return;
      start.value = clamped;
      change();
    };
    onMounted(applyMin);
    watch([() => props.min, values], applyMin);

    // Panel açılınca ve alan değişince takvim o alanın ayını gösterir; bitiş seçilmemişse başlangıçta kalır
    watch([open, activeField], () => {
      showMonthOf(
        isEndActive.value && end.value.day === null && start.value.day !== null
          ? start.value
          : activeMoment.value.value,
      );
    });

    watch(
      [open, activeField, view, start, end],
      () => {
        if (!open.value) return;
        handleHeight();
        scrollToSelectedTime();
      },
      { flush: "post" },
    );

    // Saat ya da gün seçmek panelin boyutunu değiştirmez; yalnız ay ve alan değişince yeniden yerleşir
    watch([open, activeField, view], handlePosition, { flush: "post" });

    watch(
      open,
      (isOpen, _previous, onCleanup) => {
        if (!isOpen) return;

        document.addEventListener("click", handleClickOutside);
        document.addEventListener("keydown", handleKeys);
        window.addEventListener("resize", handlePosition);
        onCleanup(() => {
          document.removeEventListener("click", handleClickOutside);
          document.removeEventListener("keydown", handleKeys);
          window.removeEventListener("resize", handlePosition);
        });
      },
      { flush: "post" },
    );

    // Dar ekranda ve dokunmatik cihazda tarayıcının kendi tarih seçicisi kullanılır
    let _media: MediaQueryList | null = null;
    const syncNative = () => {
      isNative.value = shouldUseNativeDatePicker(navigator.userAgent, Boolean(_media?.matches));
      if (isNative.value) open.value = false;
    };
    onMounted(() => {
      _media = window.matchMedia(NATIVE_DATE_PICKER_QUERY);
      _media.addEventListener("change", syncNative);
      syncNative();
    });
    onBeforeUnmount(() => _media?.removeEventListener("change", syncNative));

    // Etiketin çerçevede açtığı boşluk, etiketin genişliği kadardır
    const measurePlaceholder = () => {
      placeholderWidth.value = _placeholder.value?.getBoundingClientRect().width ?? 0;
    };
    onMounted(measurePlaceholder);
    watch([() => props.placeholder, () => props.label, () => props.validation], measurePlaceholder, { flush: "post" });

    return () => {
      // variables
      const { label, validation } = props;
      // label verilince etiket alanın üstünde sabit durur; placeholder yüzen etiket olmaz
      const placeholder = label ? undefined : props.placeholder;
      const { isOnlyClock, isClock } = mode.value;
      const clip = `calc(${placeholderWidth.value}px + 7px)`;
      const clipStyle =
        placeholder && placeholderWidth.value > 0
          ? {
              clipPath: `polygon(-15px 0, 10px -5px, 10px 5px, ${clip} 5px, ${clip} -5px, 100% -70px, calc(100% + 5px) calc(100% + 5px), -5px calc(100% + 5px))`,
            }
          : undefined;

      // refs
      const _datePickerClassName = [
        "har-date-picker",
        validation?.text ? "invalid" : undefined,
        isNative.value ? "native-picker" : undefined,
      ];

      const field = (
        <div ref={_datePicker} class={_datePickerClassName}>
          {placeholder ? (
            <label ref={_placeholder}>
              {validation ? "* " : ""}
              {placeholder}
            </label>
          ) : null}

          <div class="container" style={clipStyle}>
            {props.multiple ? renderRange() : renderSingle()}
          </div>

          {validation?.text ? <div class="har-validation-text">{validation.text}</div> : null}

          {open.value && !isNative.value ? (
            <Teleport to="body">
              <div ref={_calendar} class={["har-date-calendar", isOnlyClock ? "only-clock" : undefined]}>
                {isOnlyClock ? null : renderCalendar()}
                {isClock ? renderClock() : null}
              </div>
            </Teleport>
          ) : null}
        </div>
      );

      if (!label) return field;

      const isRequired = Boolean(validation) || (attrs.required !== undefined && attrs.required !== false);
      const inputId = (props.multiple ? undefined : (attrs.id as string | undefined)) ?? `${generatedId}-start`;

      return (
        <div class="har-input-field">
          <label id={`${generatedId}-label`} class="har-input-label" for={inputId}>
            {label}
            {isRequired ? (
              <span class="required" aria-hidden="true">
                {" *"}
              </span>
            ) : null}
          </label>
          {field}
        </div>
      );
    };
  },
  {
    name: "DatePicker",
    // class, style ve diğer nitelikler tekli seçimde input'a, aralıkta alanın çerçevesine gider
    inheritAttrs: false,
    props: {
      modelValue: null,
      multiple: { type: Boolean as unknown as PropType<never> },
      direction: null,
      min: null,
      variant: { default: "outlined" },
      color: { default: "gray" },
      border: { default: () => ({ radius: "4" as const }) },
      size: { default: "md" },
      label: null,
      placeholder: null,
      validation: null,
      disabled: Boolean,
      readonly: Boolean,
      config: null,
    },
    emits: { "update:modelValue": (_value: never) => true },
  },
);

export default DatePicker;
