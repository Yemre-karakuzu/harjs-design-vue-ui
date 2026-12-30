import {
  computed,
  defineComponent,
  Fragment,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
} from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type {
  GanttFilterState,
  GanttHistorySnapshot,
  GanttHistoryState,
  GanttTaskChangePayload,
  GanttTaskStatus,
  GanttZoomLevel,
  IGanttSlots,
  Task,
  TaskBarLayout,
} from "./IProps";
import "../../../assets/css/components/charts/gantt/styles.css";
import Checkbox from "../../form/checkbox";
import Pagination from "../../navigation/pagination";
import GanttToolbar from "./toolbar";
import ResourcePanel from "./resource-panel";
import { STATUS_KEY } from "./constants";
import {
  buildDependencyPaths,
  buildResourceRows,
  buildTaskTreeRows,
  buildTimelineUnits,
  canRedo,
  canUndo,
  cloneSnapshot,
  collectCollapsedIds,
  collectDependencies,
  computeCriticalTaskIds,
  createHistory,
  createTimelineGeometry,
  DENSITY_ROW_HEIGHT,
  expandAncestorsForMatches,
  filterTasks,
  formatGanttDateTime,
  generateGanttTimeline,
  getNonWorkingDayRanges,
  getThemeCssVars,
  hasScheduleChange,
  layoutTaskBars,
  nextZoomFromWheel,
  parseGanttDate,
  preserveFocalScroll,
  pushCommand,
  redo,
  resolveDraggedRange,
  resolveGanttLanguage,
  restoreSchedule,
  undo,
  visibleRowRange,
  visibleUnitRange,
} from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IGanttLocale from "../../../libs/core/application/locales/gantt/IGanttLocale";
import GanttTR from "../../../libs/core/application/locales/gantt/tr";
import GanttEN from "../../../libs/core/application/locales/gantt/en";

const HEADER_BAND = 56;
const EMPTY_HEIGHT = 160;
const MAX_BODY_HEIGHT = 440;
const MIN_DURATION = 15 * 60_000;
/** Bu genişlikten dar çubuklara metin sığmaz. */
const MIN_LABEL_WIDTH = 56;
/** Tıklarken elin titremesi görevi kaydırmasın diye beklenen uzaklık. */
const DRAG_THRESHOLD = 3;
/** Sürüklerken kenara bu kadar yaklaşılınca çizelge kendiliğinden kayar. */
const SCROLL_EDGE = 40;
const FILTER_STATUSES: GanttTaskStatus[] = ["planned", "in-progress", "completed", "delayed"];

type TaskDragMode = Exclude<GanttTaskChangePayload["reason"], "update">;

type DragState =
  | { mode: "pan"; clientX: number; scrollX: number }
  | { mode: TaskDragMode; task: Task; start: Date; end: Date; clientX: number; scrollX: number; moved: boolean };

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const Gantt = defineComponent(
  (props: IProps, { emit, slots }) => {
    // refs
    const _timeline = ref<HTMLDivElement | null>(null);
    let _drag: DragState | null = null;
    // Fare basılırken seçim yapıldıysa ardından gelen tıklama seçimi ikinci kez değiştirmez
    let _isPressed = false;
    let _isDragged = false;
    let _observer: ResizeObserver | null = null;

    // states
    const innerTasks = shallowRef<Task[]>(props.defaultTasks ?? []);
    const innerZoom = ref<GanttZoomLevel>(props.defaultZoom!);
    const innerSelected = shallowRef<Array<string | number>>(props.defaultSelectedIds ?? []);
    const innerSearch = ref("");
    const innerFilters = shallowRef<GanttFilterState>({});
    const showFilters = ref(false);
    const toggledIds = shallowRef<Set<string>>(new Set());
    const scrollX = ref(0);
    const scrollY = ref(0);
    const viewportWidth = ref(0);
    const tooltip = shallowRef<{ x: number; y: number; task: Task } | null>(null);
    const history = shallowRef<GanttHistoryState>(createHistory());
    const preview = shallowRef<{ id: string; start: Date; end: Date } | null>(null);
    const isMobile = ref(false);
    const now = shallowRef<Date | null>(null);
    // states -> Pagination
    const currentPage = ref(props.pagination?.currentPage ?? 1);
    const perPage = ref(props.pagination?.perPage ?? 10);

    // hooks
    const markerId = useId();
    const { t, currentLanguage } = useTranslation<IGanttLocale>(() => resolveGanttLanguage(props.config?.locale), {
      tr: { ...GanttTR },
      en: { ...GanttEN },
    });

    // variables
    const locale = computed(() => props.config?.locale);
    const tasks = computed(() => (props.defaultTasks === undefined ? (props.data ?? []) : innerTasks.value));
    const zoom = computed(() => props.zoom ?? innerZoom.value);
    const selectedIds = computed(() => props.selectedIds ?? innerSelected.value);
    const selectedSet = computed(() => new Set(selectedIds.value.map(String)));
    const filters = computed(() => props.filters ?? innerFilters.value);
    const searchQuery = computed(() => props.searchQuery ?? innerSearch.value);
    const query = computed(() => searchQuery.value || filters.value.query || "");
    const rowHeight = computed(() => DENSITY_ROW_HEIGHT[props.density!]);

    // variables -> Rows
    const filteredTasks = computed(() => filterTasks(tasks.value, { ...filters.value, query: query.value }));

    const pagedTasks = computed(() => {
      if (!props.pagination || props.config?.isServerSide) return filteredTasks.value;
      const end = currentPage.value * perPage.value;
      return filteredTasks.value.slice(end - perPage.value, end);
    });

    const rows = computed(() => {
      const matches = query.value ? new Set(pagedTasks.value.map((task) => String(task.id))) : new Set<string>();
      const openIds = expandAncestorsForMatches(tasks.value, matches);

      if (props.viewMode === "resource" && props.resources?.length) {
        return buildResourceRows(
          props.resources,
          pagedTasks.value,
          collectCollapsedIds(props.resources, toggledIds.value, openIds),
        );
      }

      return buildTaskTreeRows(pagedTasks.value, collectCollapsedIds(pagedTasks.value, toggledIds.value, openIds));
    });

    const rowIndexByTaskId = computed(
      () => new Map(rows.value.flatMap((row, index) => (row.task ? [[String(row.task.id), index] as const] : []))),
    );

    const contentHeight = computed(() => rows.value.length * rowHeight.value);
    const bodyHeight = computed(() => Math.min(contentHeight.value, MAX_BODY_HEIGHT));

    const visibleRows = computed(() =>
      visibleRowRange(scrollY.value, bodyHeight.value, rowHeight.value, rows.value.length, 4),
    );

    // variables -> Timeline
    const timeline = computed(() =>
      generateGanttTimeline(pagedTasks.value.length ? pagedTasks.value : tasks.value, {
        locale: locale.value,
        startDate: props.startDate,
        endDate: props.endDate,
        calendar: props.calendar,
      }),
    );

    const geometry = computed(() => {
      const { timelineStart, timelineEnd } = timeline.value;
      return timelineStart && timelineEnd
        ? createTimelineGeometry({ timelineStart, timelineEnd, zoom: zoom.value })
        : null;
    });

    const units = computed(() => {
      const { timelineStart, timelineEnd } = timeline.value;
      return timelineStart && timelineEnd
        ? buildTimelineUnits(timelineStart, timelineEnd, zoom.value, locale.value, props.calendar)
        : [];
    });

    const visibleUnits = computed(() => {
      if (!geometry.value) return [];
      const range = visibleUnitRange(
        scrollX.value,
        viewportWidth.value,
        geometry.value.unitWidth,
        units.value.length,
        3,
      );
      return units.value.slice(range.start, range.end + 1);
    });

    const nonWorkingRanges = computed(() => {
      const { timelineStart, timelineEnd } = timeline.value;
      return timelineStart && timelineEnd ? getNonWorkingDayRanges(timelineStart, timelineEnd, props.calendar) : [];
    });

    // variables -> Bars
    const dependencies = computed(() => collectDependencies(pagedTasks.value, props.dependencies));

    const criticalIds = computed(() =>
      props.showCriticalPath ? computeCriticalTaskIds(pagedTasks.value, dependencies.value) : new Set<string>(),
    );

    const bars = computed(() => {
      if (!geometry.value) return [];

      const moving = preview.value;
      return layoutTaskBars({
        tasks: moving
          ? pagedTasks.value.map((task) =>
              String(task.id) === moving.id ? { ...task, start: moving.start, end: moving.end } : task,
            )
          : pagedTasks.value,
        rowIndexByTaskId: rowIndexByTaskId.value,
        geometry: geometry.value,
        rowHeight: rowHeight.value,
        theme: props.theme,
        showPlanned: props.showPlanned,
        showActual: props.showActual,
      }).filter((bar) => rowIndexByTaskId.value.has(String(bar.id)));
    });

    const dependencyPaths = computed(() =>
      props.showDependencies
        ? buildDependencyPaths(dependencies.value, new Map(bars.value.map((bar) => [String(bar.id), bar])))
        : [],
    );

    // methods -> Scroll
    const setScrollX = (next: number) => {
      const max = Math.max(0, (geometry.value?.totalWidth ?? 0) - viewportWidth.value);
      scrollX.value = Math.min(Math.max(0, next), max);
    };

    const setScrollY = (next: number) => {
      scrollY.value = Math.min(Math.max(0, next), Math.max(0, contentHeight.value - bodyHeight.value));
    };

    const scrollToDate = (date: Date) => {
      if (!geometry.value) return;
      setScrollX(
        preserveFocalScroll({ focalDate: date, geometry: geometry.value, viewportWidth: viewportWidth.value }),
      );
    };

    // methods -> Zoom
    const setZoom = (next: GanttZoomLevel) => {
      innerZoom.value = next;
      emit("update:zoom", next);
    };

    const changeZoom = async (next: GanttZoomLevel) => {
      if (next === zoom.value) return;

      // Ortadaki tarih, ölçek değişince de ortada kalır
      const focalDate = geometry.value?.xToDate(scrollX.value + viewportWidth.value / 2);
      setZoom(next);
      await nextTick();
      if (focalDate) scrollToDate(focalDate);
    };

    const handleFit = () => {
      const { timelineStart, timelineEnd } = timeline.value;
      if (!timelineStart || !timelineEnd) return;

      emit("dateRangeChange", { start: timelineStart, end: timelineEnd });
      scrollX.value = 0;
      if (zoom.value !== "week") setZoom("week");
    };

    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        changeZoom(nextZoomFromWheel(zoom.value, event.deltaY));
        return;
      }

      const before = [scrollX.value, scrollY.value];
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) setScrollX(scrollX.value + event.deltaX);
      else setScrollY(scrollY.value + event.deltaY);

      // Çizelge sona geldiyse kaydırma sayfaya bırakılır
      if (before[0] !== scrollX.value || before[1] !== scrollY.value) event.preventDefault();
    };

    // methods -> Filters
    const setFilters = (next: GanttFilterState) => {
      innerFilters.value = next;
      emit("update:filters", next);
    };

    const toggleStatus = (status: GanttTaskStatus) => {
      const current = filters.value.statuses ?? [];
      setFilters({
        ...filters.value,
        statuses: current.includes(status) ? current.filter((item) => item !== status) : [...current, status],
      });
    };

    const setSearch = (next: string) => {
      innerSearch.value = next;
      emit("update:searchQuery", next);
    };

    const toggleCollapse = (id: string) => {
      const next = new Set(toggledIds.value);
      if (!next.delete(id)) next.add(id);
      toggledIds.value = next;
    };

    // methods -> Selection
    const selectTask = (task: Task, event: MouseEvent | KeyboardEvent) => {
      const id = String(task.id);
      const current = selectedIds.value;
      let next: Array<string | number> = [task.id];

      if (event.metaKey || event.ctrlKey) {
        next = selectedSet.value.has(id) ? current.filter((item) => String(item) !== id) : [...current, task.id];
      } else if (event.shiftKey && current.length) {
        const ids = rows.value.flatMap((row) => (row.task ? [row.task.id] : []));
        const from = ids.findIndex((item) => String(item) === String(current[current.length - 1]));
        const to = ids.findIndex((item) => String(item) === id);
        if (from >= 0 && to >= 0) next = ids.slice(Math.min(from, to), Math.max(from, to) + 1);
      }

      innerSelected.value = next;
      emit("update:selectedIds", next);

      const selected = new Set(next.map(String));
      emit("selectionChange", {
        selectedIds: next,
        tasks: tasks.value.filter((item) => selected.has(String(item.id))),
      });
      emit("taskSelect", task, event);
    };

    // methods -> Tasks
    const applyTasks = (next: Task[], reason: GanttTaskChangePayload["reason"]) => {
      const previousById = new Map(tasks.value.map((task) => [String(task.id), task]));
      innerTasks.value = next;
      emit("update:data", next);

      next.forEach((task) => {
        const previous = previousById.get(String(task.id));
        if (!previous || !hasScheduleChange(task, previous)) return;

        const payload: GanttTaskChangePayload = { task, previous, reason };
        emit("taskChange", payload);
        if (reason === "move") emit("taskMove", payload);
        if (reason === "resize-start" || reason === "resize-end") emit("taskResize", payload);
        if (task.resourceId !== previous.resourceId) emit("resourceChange", task, task.resourceId);
      });
    };

    const commitTask = (next: Task, reason: TaskDragMode) => {
      const previous = tasks.value;
      const nextTasks = previous.map((task) => (String(task.id) === String(next.id) ? next : task));

      history.value = pushCommand(history.value, {
        type: reason === "move" ? "move-task" : "resize-task",
        undo: cloneSnapshot(previous, []),
        redo: cloneSnapshot(nextTasks, []),
      });
      applyTasks(nextTasks, reason);
    };

    const applyHistory = (result: { state: GanttHistoryState; snapshot: GanttHistorySnapshot | null }) => {
      history.value = result.state;
      if (result.snapshot) applyTasks(restoreSchedule(tasks.value, result.snapshot.tasks), "update");
    };

    const handleUndo = () => applyHistory(undo(history.value));
    const handleRedo = () => applyHistory(redo(history.value));

    const handleKeyDown = (event: KeyboardEvent) => {
      // Metin alanında geri alma tarayıcıya aittir
      if (!(event.metaKey || event.ctrlKey) || isEditable(event.target)) return;

      const key = event.key.toLowerCase();
      if (key === "y" || (key === "z" && event.shiftKey)) {
        if (!canRedo(history.value)) return;
        event.preventDefault();
        handleRedo();
      } else if (key === "z" && canUndo(history.value)) {
        event.preventDefault();
        handleUndo();
      }
    };

    // methods -> Drag
    const listenDrag = () => {
      window.addEventListener("mousemove", handleDragMove);
      window.addEventListener("mouseup", handleDragEnd);
    };

    const stopDrag = () => {
      _drag = null;
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", handleDragEnd);
    };

    const startPan = (event: MouseEvent) => {
      if (event.button !== 0 || (event.target as Element).closest(".har-gantt-task")) return;
      _drag = { mode: "pan", clientX: event.clientX, scrollX: scrollX.value };
      listenDrag();
    };

    const startTaskDrag = (task: Task, mode: TaskDragMode, event: MouseEvent) => {
      event.stopPropagation();
      event.preventDefault();

      _isPressed = true;
      _isDragged = false;
      selectTask(task, event);

      const start = parseGanttDate(task.start);
      const end = parseGanttDate(task.end);
      if (event.button !== 0 || !start || !end) return;

      _drag = { mode, task, start, end, clientX: event.clientX, scrollX: scrollX.value, moved: false };
      listenDrag();
    };

    const scrollNearEdge = (event: MouseEvent) => {
      const rect = _timeline.value?.getBoundingClientRect();
      if (!rect) return;

      if (event.clientX > rect.right - SCROLL_EDGE) setScrollX(scrollX.value + 24);
      else if (event.clientX < rect.left + SCROLL_EDGE) setScrollX(scrollX.value - 24);

      if (event.clientY > rect.bottom - SCROLL_EDGE) setScrollY(scrollY.value + 16);
      else if (event.clientY < rect.top + SCROLL_EDGE) setScrollY(scrollY.value - 16);
    };

    const handleDragMove = (event: MouseEvent) => {
      if (!_drag) return;

      if (_drag.mode === "pan") {
        setScrollX(_drag.scrollX + _drag.clientX - event.clientX);
        return;
      }

      if (!geometry.value) return;
      if (!_drag.moved && Math.abs(event.clientX - _drag.clientX) < DRAG_THRESHOLD && !getDropResource(event)) return;

      _drag.moved = true;
      _isDragged = true;
      scrollNearEdge(event);

      const deltaX = event.clientX - _drag.clientX + scrollX.value - _drag.scrollX;
      preview.value = {
        id: String(_drag.task.id),
        // Yalnız başka satıra taşınan görevin tarihleri oynamaz
        ...(Math.abs(deltaX) < DRAG_THRESHOLD
          ? { start: _drag.start, end: _drag.end }
          : resolveDraggedRange({
              mode: _drag.mode,
              start: _drag.start,
              end: _drag.end,
              deltaMs: geometry.value.widthToDuration(deltaX),
              snap: props.snap!,
              minDurationMs: props.minDurationMs!,
              calendar: props.calendar,
            })),
      };
    };

    /** Kaynak görünümünde fare başka bir kaynağın satırındaysa o kaynağı verir. */
    const getDropResource = (event: MouseEvent): string | number | undefined => {
      if (_drag?.mode !== "move" || props.viewMode !== "resource" || !props.resources?.length || !_timeline.value) {
        return undefined;
      }

      const y = event.clientY - _timeline.value.getBoundingClientRect().top - HEADER_BAND + scrollY.value;
      const row = rows.value[Math.floor(y / rowHeight.value)];
      const target = row?.resource?.id ?? row?.task?.resourceId;
      return target !== undefined && String(target) !== String(_drag.task.resourceId) ? target : undefined;
    };

    const handleDragEnd = (event: MouseEvent) => {
      const drag = _drag;
      const range = preview.value;
      const resourceId = getDropResource(event);
      stopDrag();
      preview.value = null;
      if (!drag || drag.mode === "pan" || !range) return;

      const current = tasks.value.find((task) => String(task.id) === range.id);
      if (!current) return;

      const next = { ...current };
      if (range.start.getTime() !== drag.start.getTime()) next.start = range.start.toISOString();
      if (range.end.getTime() !== drag.end.getTime()) next.end = range.end.toISOString();
      if (resourceId !== undefined) next.resourceId = resourceId;
      if (hasScheduleChange(next, current)) commitTask(next, drag.mode);
    };

    const handleContextMenu = (task: Task | null, event: MouseEvent) => {
      if (!props.onContextMenu) return;
      event.preventDefault();
      event.stopPropagation();
      props.onContextMenu(task, event);
    };

    const handleResize = () => {
      isMobile.value = window.innerWidth <= 768;
    };

    const handlePageChange = (page: number, size: number) => {
      currentPage.value = page;
      perPage.value = size;
      props.pagination?.onChange?.(page, size);
    };

    // methods -> Render
    const formatDate = (value: Task["start"] | undefined) => {
      const date = parseGanttDate(value);
      return date ? formatGanttDateTime(date, locale.value, props.config?.timezone) : "—";
    };

    const renderTooltip = (task: Task) => (
      <div class="har-gantt-tooltip-content">
        {task.type && <div class="har-gantt-tooltip-type">{task.type}</div>}
        <div class="har-gantt-tooltip-title">
          {task.code ? `${task.code} · ` : ""}
          {task.name}
        </div>
        {task.status && (
          <div>
            {t("Gantt.Tooltip.Status")}: {t(STATUS_KEY[task.status])}
          </div>
        )}
        <div>
          {t("Gantt.Tooltip.Planned")}: {formatDate(task.plannedStart ?? task.start)} →{" "}
          {formatDate(task.plannedEnd ?? task.end)}
        </div>
        {(task.actualStart || task.actualEnd) && (
          <div>
            {t("Gantt.Tooltip.Actual")}: {formatDate(task.actualStart)} → {formatDate(task.actualEnd)}
          </div>
        )}
        {task.progress !== undefined && (
          <div>
            {t("Gantt.Tooltip.Progress")}: {task.progress}%
          </div>
        )}
        {task.quantity !== undefined && (
          <div>
            {t("Gantt.Tooltip.Quantity")}: {task.completedQuantity ?? 0} / {task.quantity}
          </div>
        )}
        {(task.machineId ?? task.resourceId) !== undefined && (
          <div>
            {t("Gantt.Tooltip.Resource")}: {String(task.machineId ?? task.resourceId)}
          </div>
        )}
      </div>
    );

    const renderFilters = () => (
      <div class="har-gantt-filters" role="region" aria-label={t("Gantt.Filters.Label")}>
        {FILTER_STATUSES.map((status) => (
          <Checkbox
            key={status}
            label={t(STATUS_KEY[status])}
            size="sm"
            color="blue"
            modelValue={!!filters.value.statuses?.includes(status)}
            onUpdate:modelValue={() => toggleStatus(status)}
          />
        ))}
        <Checkbox
          key="critical"
          label={t("Gantt.Filters.CriticalOnly")}
          size="sm"
          color="blue"
          modelValue={!!filters.value.criticalOnly}
          onUpdate:modelValue={() => setFilters({ ...filters.value, criticalOnly: !filters.value.criticalOnly })}
        />
      </div>
    );

    const renderTimeHeader = (dateToX: (date: Date) => number) => (
      <g class="har-gantt-time-header">
        <rect
          x={0}
          y={0}
          width="100%"
          height={HEADER_BAND}
          fill="var(--gantt-header-bg, var(--color-background-neutral-weaker))"
        />
        <g transform={`translate(${-scrollX.value}, 0)`}>
          {visibleUnits.value.map((unit) => {
            const x = dateToX(unit.start);
            const width = Math.max(dateToX(unit.end) - x, 1);

            return (
              <g key={unit.start.getTime()}>
                <text
                  x={x + width / 2}
                  y={22}
                  text-anchor="middle"
                  class="har-gantt-unit-primary"
                  fill={unit.isWorking === false ? "var(--red-500)" : "light-dark(var(--gray-700), var(--gray-300))"}
                >
                  {unit.label}
                </text>
                {unit.secondaryLabel && (
                  <text
                    x={x + width / 2}
                    y={38}
                    text-anchor="middle"
                    class="har-gantt-unit-secondary"
                    fill="var(--gray-500)"
                  >
                    {unit.secondaryLabel}
                  </text>
                )}
                <line
                  x1={x + width}
                  y1={8}
                  x2={x + width}
                  y2={HEADER_BAND - 8}
                  stroke="var(--gantt-grid-line)"
                  stroke-width={1}
                />
              </g>
            );
          })}
        </g>
        <line
          x1={0}
          y1={HEADER_BAND - 0.5}
          x2="100%"
          y2={HEADER_BAND - 0.5}
          stroke="var(--gantt-row-line)"
          stroke-width={1}
        />
      </g>
    );

    const renderRowBackgrounds = () =>
      rows.value.slice(visibleRows.value.start, visibleRows.value.end + 1).map((row, offset) => {
        const index = visibleRows.value.start + offset;
        const isGroup = row.kind === "resource" || row.task?.type === "production-order";
        const [even, odd] = isGroup
          ? ["var(--color-background-neutral-weakest)", "var(--color-background-neutral-weaker)"]
          : ["var(--color-background-default)", "var(--gantt-row-alt)"];

        return (
          <rect
            key={row.id}
            x={0}
            y={index * rowHeight.value}
            width="100%"
            height={rowHeight.value}
            fill={index % 2 ? odd : even}
            pointer-events="none"
          />
        );
      });

    const renderGrid = (dateToX: (date: Date) => number, width: number) => (
      <>
        {nonWorkingRanges.value.map((range) => {
          const x = dateToX(range.start);
          return (
            <rect
              key={`off-${range.start.getTime()}`}
              x={x}
              y={0}
              width={dateToX(range.end) - x}
              height={contentHeight.value}
              fill={`url(#${markerId}-stripes)`}
              pointer-events="none"
            />
          );
        })}
        {visibleUnits.value.map((unit) => (
          <line
            key={`unit-${unit.start.getTime()}`}
            x1={dateToX(unit.start)}
            y1={0}
            x2={dateToX(unit.start)}
            y2={contentHeight.value}
            stroke="var(--gantt-grid-line)"
            stroke-width={1}
            pointer-events="none"
          />
        ))}
        {rows.value.slice(visibleRows.value.start, visibleRows.value.end + 1).map((_row, offset) => {
          const index = visibleRows.value.start + offset;
          const y = (index + 1) * rowHeight.value - 0.5;
          return (
            <line
              key={`row-${index}`}
              x1={0}
              y1={y}
              x2={width}
              y2={y}
              stroke="var(--gantt-row-line)"
              stroke-width={1}
              pointer-events="none"
            />
          );
        })}
      </>
    );

    const renderToday = (x: number) => (
      <g pointer-events="none">
        <line
          x1={x}
          y1={0}
          x2={x}
          y2={contentHeight.value}
          stroke="var(--gantt-today)"
          stroke-width={props.theme?.todayLine?.width ?? 1.5}
        />
        <rect x={x + 2} y={4} width={52} height={16} rx={3} fill="var(--gantt-today)" />
        <text x={x + 28} y={15} text-anchor="middle" fill="var(--color-text-on-dark)" font-size={9} font-weight={700}>
          {t("Gantt.Today")}
        </text>
      </g>
    );

    const renderDependencies = () =>
      dependencyPaths.value.map((path) =>
        slots.dependency ? (
          <Fragment key={path.id}>{slots.dependency({ path })}</Fragment>
        ) : (
          <path
            key={path.id}
            d={path.d}
            fill="none"
            stroke="var(--gantt-dependency, var(--gray-600))"
            stroke-width={props.theme?.dependency?.width ?? 1.25}
            marker-end={`url(#${markerId}-arrow)`}
            pointer-events="none"
          />
        ),
      );

    const getBarEvents = (task: Task) => ({
      role: "button",
      tabindex: 0,
      "aria-label": `${task.code ?? ""} ${task.name}`.trim(),
      onMouseenter: (event: MouseEvent) => {
        tooltip.value = { x: event.clientX, y: event.clientY, task };
      },
      onMousemove: (event: MouseEvent) => {
        tooltip.value = { x: event.clientX, y: event.clientY, task };
      },
      onMouseleave: () => {
        tooltip.value = null;
      },
      onMousedown: (event: MouseEvent) => startTaskDrag(task, "move", event),
      onClick: (event: MouseEvent) => {
        if (!_isPressed) selectTask(task, event);
        // Sürüklemenin sonundaki tıklama görevi açmaz
        if (!_isDragged) emit("taskClick", task, event);
        _isPressed = false;
        _isDragged = false;
      },
      onDblclick: (event: MouseEvent) => emit("taskDoubleClick", task, event),
      onContextmenu: (event: MouseEvent) => handleContextMenu(task, event),
      onKeydown: (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        selectTask(task, event);
      },
    });

    const renderMilestone = (bar: TaskBarLayout) => {
      if (slots.milestone) return <Fragment key={bar.id}>{slots.milestone({ bar })}</Fragment>;

      const half = (bar.height * 0.7) / 2;
      const isSelected = selectedSet.value.has(String(bar.id));

      return (
        <g
          key={bar.id}
          class="har-gantt-task har-gantt-milestone"
          transform={`translate(${bar.x}, ${bar.y + bar.height / 2})`}
          {...getBarEvents(bar.task)}
        >
          <polygon
            points={`0,${-half} ${half},0 0,${half} ${-half},0`}
            fill={bar.color}
            stroke={isSelected ? "var(--gantt-selection, light-dark(var(--blue-700), var(--blue-300)))" : "none"}
            stroke-width={isSelected ? 2 : 0}
          />
        </g>
      );
    };

    const renderBarContent = (bar: TaskBarLayout) => {
      if (bar.width <= MIN_LABEL_WIDTH) return null;
      if (slots["task-content"]) return slots["task-content"]({ bar });

      return (
        <text
          x={bar.x + 10}
          y={bar.y + bar.height / 2 + 4}
          font-size={11}
          font-weight={600}
          fill="var(--color-text-on-dark)"
          style={{ pointerEvents: "none" }}
        >
          {bar.task.code ? `${bar.task.code}  ` : ""}
          {bar.task.name}
        </text>
      );
    };

    const renderHandle = (bar: TaskBarLayout, mode: "resize-start" | "resize-end") => (
      <rect
        class="har-gantt-resize-handle"
        x={mode === "resize-start" ? bar.x - 2 : bar.x + bar.width - 4}
        y={bar.y}
        width={6}
        height={bar.height}
        fill="transparent"
        style={{ cursor: "ew-resize" }}
        onMousedown={(event: MouseEvent) => startTaskDrag(bar.task, mode, event)}
      />
    );

    const renderBar = (bar: TaskBarLayout) => {
      if (slots.task) return <Fragment key={bar.id}>{slots.task({ bar })}</Fragment>;
      if (bar.isMilestone) return renderMilestone(bar);

      const isSelected = selectedSet.value.has(String(bar.id));
      const isCritical = criticalIds.value.has(String(bar.id));
      const isHit =
        !!query.value && `${bar.task.name} ${bar.task.code ?? ""}`.toLowerCase().includes(query.value.toLowerCase());

      let stroke = "transparent";
      if (isSelected) stroke = "var(--gantt-selection)";
      else if (isCritical) stroke = "var(--color-border-danger)";
      else if (isHit) stroke = "var(--yellow-600)";

      return (
        <g
          key={bar.id}
          class={[
            "har-gantt-task",
            isSelected ? "is-selected" : undefined,
            isCritical ? "is-critical" : undefined,
            isHit ? "is-search-hit" : undefined,
          ]}
          {...getBarEvents(bar.task)}
        >
          {bar.planned && (
            <rect
              x={bar.planned.x}
              y={bar.y - 3}
              width={bar.planned.width}
              height={3}
              fill="var(--gantt-planned, var(--gray-400))"
              opacity={props.theme?.planned?.opacity ?? 0.7}
              rx={1}
              pointer-events="none"
            />
          )}
          {bar.actual && (
            <rect
              x={bar.actual.x}
              y={bar.y + bar.height}
              width={bar.actual.width}
              height={3}
              fill="var(--gantt-actual, var(--orange-500))"
              opacity={props.theme?.actual?.opacity ?? 0.85}
              rx={1}
              pointer-events="none"
            />
          )}

          <rect
            x={bar.x}
            y={bar.y}
            width={bar.width}
            height={bar.height}
            fill={bar.color}
            rx={4}
            stroke={stroke}
            stroke-width={isSelected || isCritical || isHit ? 1.5 : 0}
          />

          {props.showProgress && bar.progressWidth > 0 && (
            <rect
              x={bar.x}
              y={bar.y}
              width={Math.min(bar.progressWidth, bar.width)}
              height={bar.height}
              fill="var(--gantt-progress)"
              rx={4}
              pointer-events="none"
            />
          )}

          {renderBarContent(bar)}
          {renderHandle(bar, "resize-start")}
          {renderHandle(bar, "resize-end")}
        </g>
      );
    };

    const renderTimeline = () => {
      if (!geometry.value || rows.value.length === 0) {
        return (
          <div class="har-gantt-empty">
            {props.loading ? t("Gantt.Loading") : (props.emptyText ?? t("Gantt.Empty"))}
          </div>
        );
      }

      const { dateToX, totalWidth } = geometry.value;
      const todayX = props.showToday && now.value ? dateToX(now.value) : null;

      return (
        <svg
          class="har-gantt-chart-svg"
          width="100%"
          height={HEADER_BAND + bodyHeight.value}
          role="img"
          aria-label={t("Gantt.Timeline.Label")}
          onMousedown={startPan}
          onContextmenu={(event: MouseEvent) => handleContextMenu(null, event)}
        >
          <defs>
            <marker
              id={`${markerId}-arrow`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--gantt-dependency, var(--gray-600))" />
            </marker>
            <pattern id={`${markerId}-stripes`} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="var(--gantt-non-working)" />
              <path
                d="M0 6 L6 0"
                stroke="color-mix(in srgb, var(--color-border-strong) 35%, transparent)"
                stroke-width={0.75}
              />
            </pattern>
          </defs>

          {renderTimeHeader(dateToX)}

          <g transform={`translate(0, ${HEADER_BAND})`}>
            <svg x={0} y={0} width="100%" height={bodyHeight.value} overflow="hidden">
              <g transform={`translate(0, ${-scrollY.value})`}>
                {renderRowBackgrounds()}

                <g transform={`translate(${-scrollX.value}, 0)`}>
                  {renderGrid(dateToX, totalWidth)}
                  {todayX !== null && todayX >= 0 && todayX <= totalWidth && renderToday(todayX)}
                  {renderDependencies()}
                  {bars.value
                    .filter((bar) => bar.rowIndex >= visibleRows.value.start && bar.rowIndex <= visibleRows.value.end)
                    .map(renderBar)}
                </g>
              </g>
            </svg>
          </g>
        </svg>
      );
    };

    const renderFooter = () => {
      const total = props.pagination?.totalRecords || filteredTasks.value.length;
      // Sayfalama yoksa görevlerin tümü ekrandadır
      const from = props.pagination ? (currentPage.value - 1) * perPage.value + 1 : 1;
      const to = props.pagination ? Math.min(currentPage.value * perPage.value, total) : total;
      const range = [Math.min(from, total), to, total];

      return (
        <div class="footer">
          <span>
            {isMobile.value ? (
              <strong>{t("Gantt.Pagination.Range", ...range)}</strong>
            ) : (
              t("Gantt.Pagination.Information", ...range)
            )}
          </span>

          {props.pagination && (
            <Pagination
              totalRecords={props.config?.isServerSide ? props.pagination.totalRecords : filteredTasks.value.length}
              modelValue={currentPage.value}
              perPage={perPage.value}
              locale={currentLanguage.value}
              showTotal={false}
              onChange={handlePageChange}
            />
          )}
        </div>
      );
    };

    // effects
    // Satırlar ya da ölçek değişince kaydırma konumu yeni sınırların içinde kalır
    watch([contentHeight, bodyHeight], () => setScrollY(scrollY.value));
    watch([() => geometry.value?.totalWidth, viewportWidth], () => setScrollX(scrollX.value));

    watch([() => props.pagination?.currentPage, () => props.pagination?.perPage], ([page, size]) => {
      if (page !== undefined) currentPage.value = page;
      if (size !== undefined) perPage.value = size;
    });

    onMounted(() => {
      // Bugün çizgisi sunucunun saatiyle çizilmesin diye tarih tarayıcıda okunur
      now.value = new Date();
      handleResize();
      window.addEventListener("resize", handleResize);
      window.addEventListener("keydown", handleKeyDown);

      if (!_timeline.value) return;
      viewportWidth.value = _timeline.value.clientWidth;
      _observer = new ResizeObserver(() => {
        viewportWidth.value = _timeline.value?.clientWidth ?? 0;
      });
      _observer.observe(_timeline.value);
    });

    onBeforeUnmount(() => {
      stopDrag();
      _observer?.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKeyDown);
    });

    return () => (
      <div
        class={["har-gantt-chart", props.loading ? "is-loading" : undefined]}
        style={{
          ...getThemeCssVars(props.theme),
          "--gantt-header-height": `${HEADER_BAND}px`,
          "--gantt-row-height": `${rowHeight.value}px`,
        }}
        role="application"
        aria-label={props.title ?? t("Gantt.Label")}
      >
        {props.showToolbar &&
          (slots.header ? (
            slots.header()
          ) : (
            <GanttToolbar
              title={props.title}
              description={props.description}
              zoom={zoom.value}
              canUndo={canUndo(history.value)}
              canRedo={canRedo(history.value)}
              searchQuery={searchQuery.value}
              showFilters={showFilters.value}
              locale={locale.value}
              onZoomChange={changeZoom}
              onToday={() => scrollToDate(new Date())}
              onFit={handleFit}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onSearchChange={setSearch}
              onToggleFilters={() => {
                showFilters.value = !showFilters.value;
              }}
            />
          ))}

        {showFilters.value && renderFilters()}

        <div
          class="har-gantt-main"
          style={{ height: `${HEADER_BAND + (rows.value.length === 0 ? EMPTY_HEIGHT : bodyHeight.value)}px` }}
        >
          <ResourcePanel
            rows={rows.value}
            columns={props.columns}
            rowHeight={rowHeight.value}
            headerHeight={HEADER_BAND}
            scrollTop={scrollY.value}
            selectedIds={selectedSet.value}
            config={props.config}
            onScrollTop={setScrollY}
            onToggleCollapse={toggleCollapse}
            onRowClick={(row, event) => {
              if (!row.task) return;
              selectTask(row.task, event);
              emit("taskClick", row.task, event);
            }}
          >
            {slots["resource-row"] ? { "resource-row": slots["resource-row"] } : undefined}
          </ResourcePanel>

          <div ref={_timeline} class="har-gantt-timeline" onWheel={handleWheel}>
            {renderTimeline()}
          </div>
        </div>

        {tooltip.value && (
          <div
            class="har-gantt-tooltip"
            style={{ left: `${tooltip.value.x + 12}px`, top: `${tooltip.value.y + 12}px` }}
            role="tooltip"
          >
            {slots.tooltip ? slots.tooltip({ task: tooltip.value.task }) : renderTooltip(tooltip.value.task)}
          </div>
        )}

        {renderFooter()}
      </div>
    );
  },
  {
    name: "Gantt",
    props: {
      title: String,
      description: String,
      data: null,
      defaultTasks: null,
      resources: null,
      dependencies: null,
      startDate: null,
      endDate: null,
      zoom: null,
      defaultZoom: { default: "day" },
      viewMode: { default: "task" },
      density: { default: "comfortable" },
      snap: { default: "15min" },
      minDurationMs: { type: Number, default: MIN_DURATION },
      columns: null,
      calendar: null,
      theme: null,
      showToday: { type: Boolean, default: true },
      showCriticalPath: Boolean,
      showPlanned: { type: Boolean, default: true },
      showActual: { type: Boolean, default: true },
      showProgress: { type: Boolean, default: true },
      showDependencies: { type: Boolean, default: true },
      showToolbar: { type: Boolean, default: true },
      filters: null,
      searchQuery: null,
      selectedIds: null,
      defaultSelectedIds: null,
      pagination: null,
      config: null,
      loading: Boolean,
      emptyText: String,
      onContextMenu: null,
    },
    emits: {
      "update:data": (_tasks: Task[]) => true,
      "update:zoom": (_zoom: GanttZoomLevel) => true,
      "update:filters": (_filters: GanttFilterState) => true,
      "update:searchQuery": (_query: string) => true,
      "update:selectedIds": (_ids: Array<string | number>) => true,
      taskClick: (_task: Task, _event: MouseEvent) => true,
      taskDoubleClick: (_task: Task, _event: MouseEvent) => true,
      taskChange: (_payload: GanttTaskChangePayload) => true,
      taskMove: (_payload: GanttTaskChangePayload) => true,
      taskResize: (_payload: GanttTaskChangePayload) => true,
      taskSelect: (_task: Task, _event: MouseEvent | KeyboardEvent) => true,
      selectionChange: (_payload: { selectedIds: Array<string | number>; tasks: Task[] }) => true,
      resourceChange: (_task: Task, _resourceId: string | number | undefined) => true,
      dateRangeChange: (_range: { start: Date; end: Date }) => true,
    },
    slots: Object as SlotsType<IGanttSlots>,
  },
);

export default Gantt;
