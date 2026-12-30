import { Fragment, defineComponent, isVNode, nextTick, onMounted, shallowRef, watch } from "vue";
import type { CSSProperties, VNodeChild } from "vue";
import type { Column, Config, ITableSlots, Row } from "../IProps";
import Checkbox from "../../../form/checkbox";
import { Icon } from "../../../icons";
import Editable from "./Editable";
import { ExtractKey, GetColumnValue, GetTreeLineLeft, GetTreePaddingLeft, IsSubrowBranchEnd } from "../Helpers";
import { IsInteractiveRowTarget, IsRowPointerDrag } from "../rowClick";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../../libs/core/application/locales/table/ITableLocale";
import TableTR from "../../../../libs/core/application/locales/table/tr";
import TableEN from "../../../../libs/core/application/locales/table/en";

const CELL_STYLE: CSSProperties = { display: "table-cell", verticalAlign: "middle" };

interface IProps {
  rows: Row[];
  columns: Column[];
  config: Config<Row>;
  /** Alt satır tek hücrede çizilirken kapladığı sütun sayısı. */
  columnNumber: number;
  /** Açık alt satırların anahtarları. */
  openRows: Record<string, boolean>;
  hasSelection: boolean;
  draggable: boolean;
  trackBy?: (item: Row) => string;
  isSelected: (item: Row) => boolean;
  selectionDisabled?: (item: Row) => boolean;
  rowBackgroundColor?: (item: Row) => string;
  cells: ITableSlots<Row>;
  onSelect: (item: Row, selected: boolean) => void;
  onToggle: (key: string) => void;
  onEditable?: (item: Row, trackByValue: string, currentKey?: keyof Row | null) => void;
  onRowClick?: (item: Row, event: MouseEvent | KeyboardEvent) => void;
}

interface IRenderCell {
  item: Row;
  column: Column;
  index: number;
  cIndex: number;
  /** Ana satırda 0, alt satırlarda 1'den başlar. */
  level: number;
  paddingLeft?: string;
  isBranchEnd?: boolean;
  hasExpandedChildren?: boolean;
}

const TBody = defineComponent(
  (props: IProps) => {
    // refs
    const _rows = new Map<number, HTMLTableRowElement>();
    let _pointerDown: { x: number; y: number } | null = null;

    // states
    const rowHeights = shallowRef<number[]>([]);

    // hooks
    const { t } = useTranslation<ITableLocale>(() => String(props.config.locale ?? "tr"), {
      tr: { ...TableTR },
      en: { ...TableEN },
    });

    // methods
    const getSubitems = (item: Row) => item[props.config.subrow?.selector ?? "subitems"];
    const isOpen = (item: Row, key: string) => Boolean(props.openRows[key] && getSubitems(item));

    const getRowEvents = (item: Row) => {
      if (!props.onRowClick) return {};

      return {
        tabindex: 0,
        onPointerdown: (event: PointerEvent) => {
          _pointerDown = { x: event.clientX, y: event.clientY };
        },
        onClick: (event: MouseEvent) => {
          const dragged = IsRowPointerDrag(_pointerDown, { x: event.clientX, y: event.clientY });
          _pointerDown = null;
          if (!dragged && !IsInteractiveRowTarget(event.target)) props.onRowClick?.(item, event);
        },
        onKeydown: (event: KeyboardEvent) => {
          if ((event.key !== "Enter" && event.key !== " ") || event.target !== event.currentTarget) return;
          event.preventDefault();
          props.onRowClick?.(item, event);
        },
      };
    };

    const getSticky = (style?: CSSProperties) => ({
      class: "sticky sticky-left",
      "data-sticky-position": "left",
      style,
    });

    // Ölçüm, önceden yazılan yükseklikler kaldırılarak yapılır; yoksa her ölçümde satır biraz daha uzar
    const measureRows = () => {
      const rows = props.rows.map((_, index) => _rows.get(index));
      const getStickyCells = (row?: HTMLElement) =>
        [...(row?.children ?? [])].filter(
          (cell): cell is HTMLElement => cell instanceof HTMLElement && "stickyPosition" in cell.dataset,
        );

      rows.forEach((row) => getStickyCells(row).forEach((cell) => (cell.style.height = "")));
      const heights = rows.map((row) => Math.round(row?.getBoundingClientRect().height ?? 0));
      const isSame =
        heights.length === rowHeights.value.length && heights.every((height, i) => height === rowHeights.value[i]);

      rowHeights.value = heights;
      if (!isSame) return;

      // Değer değişmediği için Vue yeniden yazmaz; kaldırılan yükseklik elle geri verilir
      rows.forEach((row, index) => {
        if (heights[index] <= 0) return;
        getStickyCells(row).forEach((cell) => (cell.style.height = `${heights[index]}px`));
      });
    };

    const renderToggle = (item: Row, key: string) => {
      const isPassive = !getSubitems(item);

      return (
        <td {...getSticky(CELL_STYLE)} class="subrow-col sticky sticky-left">
          <div
            class="subitem-open-button-wrapper"
            style={{ display: "flex", justifyContent: "center", alignItems: "center" }}
          >
            <span
              class={[
                "subitem-open-button",
                props.openRows[key] ? "opened" : undefined,
                isPassive ? "passive passive-arrow" : undefined,
              ]}
              onClick={() => {
                if (!isPassive) props.onToggle(key);
              }}
            />
          </div>
        </td>
      );
    };

    const renderTreeLines = (level: number, isBranchEnd: boolean, hasExpandedChildren: boolean) => (
      <div class="tree-lines" aria-hidden="true">
        {Array.from({ length: level - 1 }, (_, line) => (
          <span
            key={line}
            class={["tree-vline is-guide", isBranchEnd && line === level - 2 ? "is-end" : undefined]}
            style={{ left: GetTreeLineLeft(line) }}
          />
        ))}
        <span
          class={["tree-vline is-rail", isBranchEnd ? "is-end" : undefined]}
          style={{ left: GetTreeLineLeft(level - 1) }}
        />
        <span class="tree-fork" style={{ left: GetTreeLineLeft(level - 1) }} />
        {hasExpandedChildren ? <span class="tree-vline is-descent" style={{ left: GetTreeLineLeft(level) }} /> : null}
      </div>
    );

    const renderCell = ({
      item,
      column,
      index,
      cIndex,
      level,
      paddingLeft,
      isBranchEnd = false,
      hasExpandedChildren = false,
    }: IRenderCell) => {
      if (column.isShow === false) return null;

      // variables
      const { alignContent, sticky, textWrap, width } = column.config ?? {};
      const id = props.trackBy?.(item) ?? String(index);
      const key = ExtractKey<Row>(column.key);
      const value = GetColumnValue(item, column.key);
      const cellSlot = key === null ? undefined : props.cells[`cell-${String(key)}`];
      const height = level === 0 && sticky ? rowHeights.value[index] : 0;
      // Ağaç girintisi solda yapışık olmayan ilk sütuna verilir
      const isIndented = column === props.columns.find((entry) => entry.config?.sticky !== "left");
      const hasTreeLines = Boolean(props.config.isTreeView) && isIndented && level > 0;

      const renderContent = (): VNodeChild => {
        if (cellSlot) return cellSlot({ item, value, index });

        const content = column.render ? column.render(item) : (value as VNodeChild);
        if (isVNode(content)) return content;
        if (column.editable && props.onEditable) {
          return (
            <Editable
              key={`editable-${id}`}
              column={column}
              item={item}
              trackByValue={id}
              onEditable={props.onEditable}
              config={props.config}
            />
          );
        }

        return (
          <span class={hasTreeLines ? "tree-cell-content" : undefined}>
            {typeof content === "boolean" ? null : content}
          </span>
        );
      };

      return (
        <td
          key={`cell-${id}-${cIndex}`}
          class={[
            alignContent ? `align-content-${alignContent}` : undefined,
            sticky ? `sticky sticky-${sticky}` : undefined,
            textWrap ? `text-${textWrap}` : undefined,
          ]}
          style={STYLE.Compact({
            height: height ? `${height}px` : undefined,
            width: STYLE.ToLength(width),
            minWidth: STYLE.ToLength(width),
            maxWidth: STYLE.ToLength(width),
            overflow: width ? "hidden" : undefined,
          })}
          data-sticky-position={sticky}
        >
          <div
            class={["table-cell", hasTreeLines ? "tree-cell" : undefined]}
            style={{ paddingLeft: hasTreeLines ? GetTreePaddingLeft(level) : isIndented ? paddingLeft : undefined }}
          >
            {hasTreeLines ? renderTreeLines(level, isBranchEnd, hasExpandedChildren) : null}
            {renderContent()}
          </div>
        </td>
      );
    };

    const renderSubrows = (parentItem: Row, parentKey: string, level: number, depth: number): VNodeChild => {
      // variables
      const items = getSubitems(parentItem);
      const { subrow, isTreeView } = props.config;
      const typeClassName = subrow?.button ? "type-b" : "type-a";
      // Her satır kendi hücrelerini alır; aynı düğüm iki yerde çizilemez
      const renderEmptyCells = () => [
        props.draggable ? <td {...getSticky(CELL_STYLE)} class="dnd-col sticky sticky-left" /> : null,
        props.hasSelection ? <td {...getSticky(CELL_STYLE)} /> : null,
      ];

      if (props.cells.subrow || subrow?.render) {
        return (
          <tr key={`${parentKey}-content`} class={["subrow-item", typeClassName]} data-level={level}>
            {renderEmptyCells()}
            {subrow?.button ? <td {...getSticky()} /> : null}
            <td
              {...(props.columnNumber > 0 ? getSticky() : {})}
              colspan={props.columnNumber || props.columns.length || 1}
              style={{ ...subrow?.render?.styles, padding: "var(--space-8)" }}
            >
              {props.cells.subrow
                ? props.cells.subrow({ item: parentItem, items })
                : subrow?.render?.element?.(parentItem, items)}
            </td>
          </tr>
        );
      }

      return (items as Row[]).map((item, index) => {
        // variables
        const id = props.trackBy?.(item) ?? `sub-${index}`;
        const key = `${parentKey}.${id}`;
        const hasExpandedChildren = isOpen(item, key);
        const isBranchEnd = IsSubrowBranchEnd(index, (items as Row[]).length, hasExpandedChildren);

        return (
          <Fragment key={key}>
            <tr
              {...getRowEvents(item)}
              class={[
                "subrow-item",
                typeClassName,
                isBranchEnd && isTreeView ? "branch-end" : undefined,
                props.onRowClick ? "is-clickable" : undefined,
              ]}
              data-level={level}
            >
              {renderEmptyCells()}
              {subrow?.button ? renderToggle(item, key) : null}
              {props.columns.map((column, cIndex) =>
                renderCell({
                  item,
                  column,
                  index,
                  cIndex,
                  level,
                  paddingLeft: isTreeView ? undefined : `${depth * 1.75}rem`,
                  isBranchEnd,
                  hasExpandedChildren,
                }),
              )}
            </tr>
            {hasExpandedChildren ? renderSubrows(item, key, level + 1, depth + 0.75) : null}
          </Fragment>
        );
      });
    };

    const renderRow = (item: Row, index: number): VNodeChild => {
      // variables
      const id = props.trackBy?.(item) ?? String(index);
      const isDraggable = props.draggable && props.rows.length > 1;

      return (
        <Fragment key={id}>
          <tr
            ref={(element) => {
              if (element) _rows.set(index, element as HTMLTableRowElement);
              else _rows.delete(index);
            }}
            {...getRowEvents(item)}
            class={[isDraggable ? "draggable" : undefined, props.onRowClick ? "is-clickable" : undefined]}
            style={props.rowBackgroundColor ? { backgroundColor: props.rowBackgroundColor(item) } : undefined}
            draggable={isDraggable || undefined}
          >
            {props.draggable ? (
              <td {...getSticky(CELL_STYLE)} class="dnd-col sticky sticky-left">
                <div class="flex justify-content-center align-items-center" style={{ width: "100%", height: "100%" }}>
                  <span class="dnd-handle" aria-hidden="true">
                    <Icon icon="GripVertical" size={16} />
                  </span>
                </div>
              </td>
            ) : null}

            {props.hasSelection ? (
              <td {...getSticky(CELL_STYLE)}>
                <div class="flex justify-content-center align-items-center" style={{ width: "100%", height: "100%" }}>
                  <Checkbox
                    variant="filled"
                    color="primary"
                    modelValue={props.isSelected(item)}
                    onUpdate:modelValue={(selected) => props.onSelect(item, selected)}
                    disabled={props.selectionDisabled?.(item)}
                  />
                </div>
              </td>
            ) : null}

            {props.config.subrow?.button ? renderToggle(item, id) : null}

            {props.columns.map((column, cIndex) =>
              renderCell({ item, column, index, cIndex, level: 0, paddingLeft: "1rem" }),
            )}
          </tr>
          {isOpen(item, id) ? renderSubrows(item, id, 1, 1.5) : null}
        </Fragment>
      );
    };

    // effects
    onMounted(measureRows);
    watch(() => props.rows, measureRows, { flush: "post" });

    // Alt satır açılınca yapışık sütunlar yeni satırlarda da yerine otursun diye kaydırma tetiklenir
    watch(
      () => props.openRows,
      async () => {
        await nextTick();
        const content = _rows.get(0)?.closest("div");
        if (!content || content.scrollLeft <= 0) return;

        const { scrollLeft } = content;
        requestAnimationFrame(() => {
          content.scrollLeft = scrollLeft + 1;
          content.scrollLeft = scrollLeft;
        });
      },
    );

    return () =>
      props.rows.length > 0 ? (
        <>{props.rows.map(renderRow)}</>
      ) : (
        <tr>
          <td colspan={props.columns.filter((column) => column.isShow !== false).length || 1}>
            <div class="no-item">
              <Icon icon="Inbox-Fill" fill="currentColor" size={64} style={{ position: "relative", zIndex: 1 }} />
              <span>{t("Table.Body.NoData.Text")}</span>
              <p>{t("Table.Body.NoData.Hint")}</p>
            </div>
          </td>
        </tr>
      );
  },
  {
    name: "Table.Body",
    props: {
      rows: { type: Array as unknown as () => Row[], required: true },
      columns: { type: Array as unknown as () => Column[], required: true },
      config: { type: Object as unknown as () => IProps["config"], required: true },
      columnNumber: { type: Number, required: true },
      openRows: { type: Object as unknown as () => IProps["openRows"], required: true },
      hasSelection: { type: Boolean, required: true },
      draggable: { type: Boolean, required: true },
      trackBy: null,
      isSelected: { type: Function as unknown as () => IProps["isSelected"], required: true },
      selectionDisabled: null,
      rowBackgroundColor: null,
      cells: { type: Object as unknown as () => IProps["cells"], required: true },
      onSelect: { type: Function as unknown as () => IProps["onSelect"], required: true },
      onToggle: { type: Function as unknown as () => IProps["onToggle"], required: true },
      onEditable: null,
      onRowClick: null,
    },
  },
);

export default TBody;
