import { defineComponent, onMounted, ref, watch } from "vue";
import type { SlotsType } from "vue";
import type { FlatRow, GanttColumn, IGanttSlots } from "../IProps";
import { STATUS_KEY } from "../constants";
import { formatGanttDateTime, parseGanttDate, resolveGanttLanguage } from "../helpers";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IGanttLocale from "../../../../libs/core/application/locales/gantt/IGanttLocale";
import GanttTR from "../../../../libs/core/application/locales/gantt/tr";
import GanttEN from "../../../../libs/core/application/locales/gantt/en";

interface IProps {
  rows: FlatRow[];
  columns?: GanttColumn[];
  rowHeight: number;
  headerHeight: number;
  scrollTop: number;
  selectedIds: Set<string>;
  config?: { locale?: Intl.LocalesArgument; timezone?: string };
  onScrollTop?: (scrollTop: number) => void;
  onToggleCollapse?: (id: string) => void;
  onRowClick?: (row: FlatRow, event: MouseEvent) => void;
}

const DEFAULT_WIDTH = 120;
const NAME_PADDING = 12;
const LEVEL_INDENT = 16;

const ResourcePanel = defineComponent(
  (props: IProps, { emit, slots }) => {
    // refs
    const _body = ref<HTMLDivElement | null>(null);

    // hooks
    const { t } = useTranslation<IGanttLocale>(() => resolveGanttLanguage(props.config?.locale), {
      tr: { ...GanttTR },
      en: { ...GanttEN },
    });

    // methods
    const getColumns = (): GanttColumn[] =>
      props.columns?.length
        ? props.columns
        : [
            { key: "name", title: t("Gantt.Column.Name"), width: 240 },
            { key: "status", title: t("Gantt.Column.Status"), width: 110 },
          ];

    const formatDate = (value: Parameters<typeof parseGanttDate>[0]) => {
      const date = parseGanttDate(value);
      return date ? formatGanttDateTime(date, props.config?.locale, props.config?.timezone) : "";
    };

    const getCellText = ({ task, resource }: FlatRow, field: string): string => {
      if (field === "code") return task?.code ?? resource?.code ?? "";
      if (!task) return "";

      switch (field) {
        case "progress":
          return task.progress !== undefined ? `${task.progress}%` : "";
        case "start":
        case "end":
        case "plannedStart":
        case "plannedEnd":
        case "actualStart":
        case "actualEnd":
          return formatDate(task[field]);
        case "machine":
        case "resourceId":
          return String(task.machineId ?? task.resourceId ?? "");
        default: {
          const value = (task as unknown as Record<string, unknown>)[field];
          return value == null ? "" : String(value);
        }
      }
    };

    const syncScroll = () => {
      if (_body.value && Math.abs(_body.value.scrollTop - props.scrollTop) > 1) {
        _body.value.scrollTop = props.scrollTop;
      }
    };

    const renderName = (row: FlatRow) => {
      const code = row.task?.code ?? row.resource?.code;

      return (
        <>
          {row.expandable ? (
            <button
              type="button"
              class={["har-gantt-collapse", row.collapsed ? "is-collapsed" : undefined]}
              aria-label={row.collapsed ? t("Gantt.Expand") : t("Gantt.Collapse")}
              onClick={(event) => {
                event.stopPropagation();
                emit("toggleCollapse", String(row.resource?.id ?? row.id));
              }}
            >
              <span class="har-gantt-collapse-icon" aria-hidden="true" />
            </button>
          ) : (
            <span class="har-gantt-collapse-spacer" />
          )}
          <span class="har-gantt-panel-name">
            {code && <span class="har-gantt-code">{code}</span>}
            <span class="har-gantt-panel-text">{row.task?.name ?? row.resource?.name ?? row.label}</span>
          </span>
        </>
      );
    };

    const renderStatus = ({ task }: FlatRow) =>
      task?.status ? (
        <span class={`har-gantt-status har-gantt-status--${task.status}`}>{t(STATUS_KEY[task.status])}</span>
      ) : (
        <span class="har-gantt-muted">—</span>
      );

    const renderCell = (row: FlatRow, column: GanttColumn, index: number) => {
      const field = column.field ?? column.key;
      const isName = index === 0 || field === "name";

      return (
        <div
          key={column.key}
          class={["har-gantt-panel-cell", column.align ? `is-${column.align}` : undefined]}
          style={{
            width: `${column.width ?? DEFAULT_WIDTH}px`,
            ...(isName ? { paddingLeft: `${NAME_PADDING + row.depth * LEVEL_INDENT}px` } : {}),
          }}
          role="gridcell"
        >
          {isName ? (
            renderName(row)
          ) : field === "status" ? (
            renderStatus(row)
          ) : (
            <span class="har-gantt-panel-text">{getCellText(row, field)}</span>
          )}
        </div>
      );
    };

    const renderRow = (row: FlatRow, index: number, columns: GanttColumn[]) => {
      const style = { top: `${index * props.rowHeight}px`, height: `${props.rowHeight}px` };
      const alt = index % 2 ? "is-alt" : undefined;

      if (slots["resource-row"]) {
        return (
          <div key={row.id} class={["har-gantt-panel-row", alt]} style={style}>
            {slots["resource-row"]({ row })}
          </div>
        );
      }

      return (
        <div
          key={row.id}
          class={[
            "har-gantt-panel-row",
            alt,
            row.task && props.selectedIds.has(String(row.task.id)) ? "is-selected" : undefined,
            row.kind === "resource" || row.task?.type === "production-order" ? "is-group" : undefined,
            row.kind === "resource" ? "is-resource" : undefined,
          ]}
          style={style}
          role="row"
          aria-level={row.depth + 1}
          aria-expanded={row.expandable ? !row.collapsed : undefined}
          onClick={(event) => emit("rowClick", row, event)}
        >
          {columns.map((column, columnIndex) => renderCell(row, column, columnIndex))}
        </div>
      );
    };

    // effects
    // Panel, zaman çizelgesiyle birlikte dikeyde kayar
    onMounted(syncScroll);
    watch(() => props.scrollTop, syncScroll, { flush: "post" });

    return () => {
      // variables
      const columns = getColumns();
      const width = columns.reduce((sum, column) => sum + (column.width ?? DEFAULT_WIDTH), 0);

      return (
        <div
          class="har-gantt-panel"
          style={{ width: `${width}px` }}
          role="treegrid"
          aria-label={t("Gantt.Panel.Label")}
        >
          <div class="har-gantt-panel-header" style={{ height: `${props.headerHeight}px` }}>
            {columns.map((column) => (
              <div
                key={column.key}
                class={[
                  "har-gantt-panel-cell",
                  "har-gantt-panel-header-cell",
                  column.align ? `is-${column.align}` : undefined,
                ]}
                style={{ width: `${column.width ?? DEFAULT_WIDTH}px` }}
              >
                {column.title}
              </div>
            ))}
          </div>

          <div
            ref={_body}
            class="har-gantt-panel-body"
            onScroll={(event) => emit("scrollTop", (event.currentTarget as HTMLElement).scrollTop)}
          >
            <div class="har-gantt-panel-rows" style={{ height: `${props.rows.length * props.rowHeight}px` }}>
              {props.rows.map((row, index) => renderRow(row, index, columns))}
            </div>
          </div>
        </div>
      );
    };
  },
  {
    name: "GanttResourcePanel",
    props: {
      rows: { type: Array as unknown as () => FlatRow[], required: true },
      columns: null,
      rowHeight: { type: Number, required: true },
      headerHeight: { type: Number, required: true },
      scrollTop: { type: Number, required: true },
      selectedIds: { type: Object as unknown as () => Set<string>, required: true },
      config: null,
    },
    emits: {
      scrollTop: (_scrollTop: number) => true,
      toggleCollapse: (_id: string) => true,
      rowClick: (_row: FlatRow, _event: MouseEvent) => true,
    },
    slots: Object as SlotsType<Pick<IGanttSlots, "resource-row">>,
  },
);

export default ResourcePanel;
