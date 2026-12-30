import type { FunctionalComponent } from "vue";
import type { Column, Config, Row, Sort } from "../IProps";
import { Icon } from "../../../icons";
import STYLE from "../../../../libs/infrastructure/shared/STYLE";
import { ExtractKey } from "../Helpers";
import { NextSortDirection } from "../search";

const SORT_ICON = { asc: "ArrowUp", desc: "ArrowDown" } as const;

interface IProps {
  columns: Column[];
  config: Config<Row>;
  sort: Sort<Row>[];
  isFilterable: (column: Column) => boolean;
  isFilterActive: (column: Column) => boolean;
  sortLabel: (title: string) => string;
  filterLabel: (title: string) => string;
  onSort: (sort: Sort<Row>[]) => void;
  onFilter: (column: Column, trigger: HTMLElement) => void;
}

const THeadCells: FunctionalComponent<IProps> = (props) =>
  props.columns.map((column, index) => {
    if (column.isShow === false) return null;

    // variables
    const { alignContent, isProperties = true, sticky, width } = column.config ?? {};
    const key = ExtractKey<Row>(column.key);
    const id = String(key ?? index);
    const direction = props.sort.find((entry) => String(entry.key) === id)?.direction ?? null;
    const isSortable = Boolean(props.config.isProperties && isProperties && column.key);
    const title = column.title ?? id;

    // methods
    const handleSort = () => {
      const next = NextSortDirection(direction);
      // Tek sütunlu sıralama: yeni sütun seçilince önceki sıralama bırakılır
      props.onSort(next && key !== null ? [{ key, direction: next }] : []);
    };

    return (
      <th
        key={`column-head-${id}`}
        class={[
          sticky ? `sticky sticky-${sticky}` : undefined,
          width ? undefined : "min-w",
          alignContent ? `align-content-${alignContent}` : undefined,
        ]}
        style={width ? { minWidth: STYLE.ToLength(width), maxWidth: STYLE.ToLength(width) } : undefined}
        data-sticky-position={sticky}
        aria-sort={
          isSortable ? (direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none") : undefined
        }
      >
        <div class="head-content">
          {isSortable ? (
            <button type="button" class="sort" aria-label={props.sortLabel(title)} onClick={handleSort}>
              <Icon icon={direction ? SORT_ICON[direction] : "ArrowDownUp"} size={16} />
              <span>{column.title}</span>
            </button>
          ) : (
            <span class="title">{column.title}</span>
          )}

          {props.isFilterable(column) ? (
            <button
              type="button"
              class={["filter-trigger", props.isFilterActive(column) ? "is-active" : undefined]}
              aria-label={props.filterLabel(title)}
              aria-haspopup="dialog"
              onClick={(event: MouseEvent) => {
                event.preventDefault();
                event.stopPropagation();
                props.onFilter(column, event.currentTarget as HTMLElement);
              }}
            >
              <Icon icon="Filter" size={16} />
            </button>
          ) : null}
        </div>
      </th>
    );
  });

THeadCells.displayName = "Table.HeadCells";
THeadCells.props = [
  "columns",
  "config",
  "sort",
  "isFilterable",
  "isFilterActive",
  "sortLabel",
  "filterLabel",
  "onSort",
  "onFilter",
];
export default THeadCells;
