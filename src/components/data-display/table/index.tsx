import { computed, defineComponent, nextTick, onMounted, ref, shallowRef, useId, watch } from "vue";
import type { CSSProperties, SlotsType } from "vue";
import type IProps from "./IProps";
import type { Column, ITableExposed, ITableSlots, Row, SearchedParam, Sort } from "./IProps";
import "../../../assets/css/components/data-display/table/styles.css";
import type { FilterDataType } from "../../../libs/infrastructure/types";
import type {
  GenericContext,
  GenericInstance,
  GenericProps,
} from "../../../libs/infrastructure/types/IGenericComponent";
import Checkbox from "../../form/checkbox";
import { Icon } from "../../icons";
import Pagination from "../../navigation/pagination";
import ColumnsPopup from "./ColumnsPopup";
import FilterPopup from "./FilterPopup";
import {
  BuildColumnGroups,
  COLUMNS_POPUP_WIDTH,
  ExtractKey,
  FILTER_POPUP_WIDTH,
  GetColumnId,
  GetColumnOrderStorageKey,
  GetColumnPdfStorageKey,
  GetColumnStorageKey,
  GetColumnValue,
  LoadColumnOrder,
  LoadColumnPdf,
  LoadColumnVisibility,
  OpenAllSubrows,
  PlaceTablePopup,
  SaveColumnOrder,
  SaveColumnPdf,
  SaveColumnVisibility,
} from "./Helpers";
import TBody from "./body/TBody";
import useTableDnd from "./dnd/useTableDnd";
import FilterContent from "./filter/FilterContent";
import GroupRow from "./header/GroupRow";
import Header from "./header/Header";
import SearchCell from "./header/SearchCell";
import THeadCells from "./header/THeadCells";
import { BuildSearchQuery, CountActiveSearches, MatchesGlobalSearch, MergeVisibleOrder } from "./search";
import { getTableSelectionState } from "./selection";
import useStickyColumns from "./state/useStickyColumns";
import useTableQuery from "./state/useTableQuery";
import useTableSearch, { VALUELESS_OPERATORS } from "./state/useTableSearch";
import { FilterOperator } from "../../../libs/infrastructure/shared/Enums";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import STYLE from "../../../libs/infrastructure/shared/STYLE";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../libs/core/application/locales/table/ITableLocale";
import TableTR from "../../../libs/core/application/locales/table/tr";
import TableEN from "../../../libs/core/application/locales/table/en";

const DEFAULT_PER_PAGE = 10;

const TableBase = defineComponent(
  (props: IProps<Row>, { emit, expose, slots }) => {
    // refs
    const _wrapper = ref<HTMLDivElement | null>(null);
    const _content = ref<HTMLDivElement | null>(null);
    const _table = ref<HTMLTableElement | null>(null);
    const _tBody = ref<HTMLTableSectionElement | null>(null);
    const _columnsButton = ref<HTMLButtonElement | null>(null);
    const _globalSearch = ref<HTMLInputElement | null>(null);
    let _filterTrigger: HTMLElement | null = null;

    // states
    const columnNumber = ref(0);
    const openRows = shallowRef<Record<string, boolean>>({});
    const sort = shallowRef<Sort<Row>[]>([]);
    const currentPage = ref(props.pagination?.currentPage ?? 1);
    const perPage = ref(props.pagination?.perPage ?? DEFAULT_PER_PAGE);
    const innerSelections = shallowRef<Row[]>([]);
    // states -> Search
    const searchOpen = ref(false);
    const globalText = ref("");
    const filter = shallowRef<{ column: Column; dataType: FilterDataType; x: number; y: number } | null>(null);
    // states -> Columns
    const columnsPopup = shallowRef<{ x: number; y: number } | null>(null);
    const visibility = shallowRef<Record<string, boolean>>({});
    const order = shallowRef<string[]>([]);
    const pdf = shallowRef<Record<string, boolean>>({});

    // hooks
    const titleId = useId();
    const { t } = useTranslation<ITableLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...TableTR },
      en: { ...TableEN },
    });
    const search = useTableSearch({
      config: () => props.config,
      onFirstPage: () => props.pagination?.onChange?.(1, perPage.value),
      onResetPage: () => (currentPage.value = 1),
      onServerSearch: (params, operator) => {
        const optionCounts = Object.fromEntries(
          props.columns.map((column) => [String(ExtractKey<Row>(column.key)), column.filters?.length ?? 0]),
        );
        emit("searchedParams", params, BuildSearchQuery(params, optionCounts), operator);
      },
    });

    // variables
    const config = computed(() => props.config ?? {});
    const hasSelection = computed(() => props.selections !== undefined || props["onUpdate:selections"] !== undefined);
    const selections = computed(() => props.selections ?? innerSelections.value);
    const hasSubrowColumn = computed(() => {
      const { button, selector = "subitems" } = config.value.subrow ?? {};
      return Boolean(button) && props.data.some((item) => selector in item);
    });

    // variables -> Columns
    const storageKey = computed(() => config.value.columnManagement?.storageKey);
    // Kaydedilen sırada olmayan (yeni eklenmiş) sütunlar sona eklenir
    const orderedColumns = computed(() => {
      if (order.value.length === 0) return props.columns;

      const remaining = new Map(props.columns.map((column, index) => [GetColumnId(column, index), column]));
      const known = order.value.flatMap((id) => {
        const column = remaining.get(id);
        remaining.delete(id);
        return column ? [column] : [];
      });

      return [...known, ...remaining.values()];
    });
    const columns = computed(() =>
      orderedColumns.value.map((column, index) => {
        const isShow = visibility.value[GetColumnId(column, index)];
        return isShow === undefined ? column : { ...column, isShow };
      }),
    );
    const columnGroups = computed(() => BuildColumnGroups(columns.value));
    const pdfColumns = computed(() =>
      orderedColumns.value.flatMap((column, index) => {
        const id = GetColumnId(column, index);
        return (pdf.value[id] ?? column.pdfExport ?? true) ? [id] : [];
      }),
    );
    const actions = computed(() => {
      const exportAction = props.actions?.export;
      if (!exportAction) return props.actions;

      return {
        ...props.actions,
        export: { ...exportAction, onClick: () => exportAction.onClick({ pdfColumns: pdfColumns.value }) },
      };
    });

    // variables -> Rows
    // Genel arama görünen sütunların değerlerinde yapılır; sunucu modunda onChange'e bırakılır
    const globalSearchData = computed(() => {
      if (config.value.isServerSide || !globalText.value.trim()) return props.data;

      return props.data.filter((item) =>
        MatchesGlobalSearch(
          columns.value.map((column) => GetColumnValue(item, column.key)),
          globalText.value,
          config.value.locale,
        ),
      );
    });
    const { rows, totalRecords } = useTableQuery({
      data: () => globalSearchData.value,
      columns: () => columns.value,
      search: () => search.params.value,
      sort: () => sort.value,
      isServerSide: () => Boolean(config.value.isServerSide),
      pagination: () => props.pagination,
      currentPage: () => currentPage.value,
      perPage: () => perPage.value,
    });

    // methods
    // trackBy verilmemişse satır, verideki yeriyle tanınır
    const getRowKey = (item: Row) => props.trackBy?.(item) ?? String(props.data.indexOf(item));
    const selectedKeys = computed(() => new Set(selections.value.map(getRowKey)));
    const selectionState = computed(() =>
      getTableSelectionState(rows.value, selections.value, {
        trackBy: getRowKey,
        isDisabled: props.selectionDisabled,
      }),
    );

    /** Denetlenecek satırları `useValidation` için anahtarlarıyla verir. */
    const notifyValidation = () => {
      const items = hasSelection.value ? selections.value : props.data;
      config.value.validation?.getChangeData?.(items.map((item) => ({ ...item, trackByValue: getRowKey(item) })));
    };

    const setSelections = (items: Row[]) => {
      innerSelections.value = items;
      props["onUpdate:selections"]?.(items);
      nextTick(notifyValidation);
    };

    const handleSelect = (item: Row, selected: boolean) => {
      const key = getRowKey(item);
      const others = selections.value.filter((entry) => getRowKey(entry) !== key);
      setSelections(selected ? [...others, item] : others);
    };

    // Kilitli satırların ve diğer sayfaların seçimine dokunulmaz
    const handleSelectAll = (selected: boolean) => {
      const enabledRows = rows.value.filter((item) => !props.selectionDisabled?.(item));
      const enabledKeys = new Set(enabledRows.map(getRowKey));

      setSelections(
        selected
          ? [...selections.value, ...enabledRows.filter((item) => !selectedKeys.value.has(getRowKey(item)))]
          : selections.value.filter((item) => !enabledKeys.has(getRowKey(item))),
      );
    };

    const handleSort = (next: Sort<Row>[]) => {
      sort.value = next;
      if (config.value.isServerSide) emitSort();
    };

    const emitSort = () => {
      const query = new URLSearchParams(sort.value.map(({ key, direction }) => [String(key), direction ?? ""]));
      emit("sortedParams", sort.value, query.toString());
    };

    const handleGlobalSearch = (text: string) => {
      globalText.value = text;
      currentPage.value = 1;
      if (config.value.isServerSide) props.pagination?.onChange?.(1, perPage.value);
      if (typeof config.value.globalSearch === "object") config.value.globalSearch.onChange?.(text);
    };

    const handleFilterOpen = (column: Column, trigger: HTMLElement) => {
      const firstValue = props.data[0] ? GetColumnValue(props.data[0], column.key) : undefined;
      const dataType = column.filterDataType ?? (firstValue == null ? "string" : (typeof firstValue as FilterDataType));

      _filterTrigger = trigger;
      filter.value = {
        column,
        // Hazır seçenekleri olan sütunda menü metin koşulu yerine seçim listesi gösterir
        dataType: column.filters?.length && column.filterDataType !== "boolean" ? "object" : dataType,
        ...PlaceTablePopup(trigger.getBoundingClientRect(), FILTER_POPUP_WIDTH),
      };
      handleScroll();
    };

    const isColumnFilterable = (column: Column) =>
      Boolean(config.value.isSearchable && column.key) &&
      !["date", "datetime-local"].includes(column.filterDataType ?? "");

    // Huni yalnız filtre menüsünden gelen bir koşul varken vurgulanır; düz metin araması sayılmaz
    const isColumnFilterActive = (column: Column) => {
      const param = search.params.value?.[String(ExtractKey<Row>(column.key))];
      if (!param) return false;

      return (
        Array.isArray(param) ||
        typeof param.value === "object" ||
        param.operator !== FilterOperator.Contains ||
        Boolean(column.filters?.length)
      );
    };

    const handleVisibilityChange = (next: Record<string, boolean>) => {
      visibility.value = next;
      SaveColumnVisibility(GetColumnStorageKey(storageKey.value, props.title), next);
    };

    const handleOrderChange = (next: string[]) => {
      order.value = next;
      SaveColumnOrder(GetColumnOrderStorageKey(storageKey.value, props.title), next);
    };

    const handlePdfChange = (next: Record<string, boolean>) => {
      pdf.value = next;
      SaveColumnPdf(GetColumnPdfStorageKey(storageKey.value, props.title), next);
    };

    const loadColumns = () => {
      visibility.value = LoadColumnVisibility(GetColumnStorageKey(storageKey.value, props.title));
      order.value = LoadColumnOrder(GetColumnOrderStorageKey(storageKey.value, props.title));
      pdf.value = LoadColumnPdf(GetColumnPdfStorageKey(storageKey.value, props.title));
    };

    const measureColumns = () => {
      if (!_wrapper.value) return;

      const { right } = _wrapper.value.getBoundingClientRect();
      const heads = [..._wrapper.value.querySelectorAll("thead > tr > th")];
      columnNumber.value = heads.filter((head) => head.getBoundingClientRect().left < right).length - 1;
      handleScroll();
    };

    const filterCleaner = () => {
      search.clearAll();
      filter.value = null;
      globalText.value = "";
      currentPage.value = 1;
      props.pagination?.onChange?.(1, perPage.value);
    };

    // hooks -> Rows
    const handleScroll = useStickyColumns(
      _content,
      () =>
        `${columns.value.length}:${rows.value.length}:${currentPage.value}:${perPage.value}:${columnGroups.value?.length ?? 0}:${props.onDnd ? 1 : 0}`,
    );
    const dndEvents = useTableDnd({
      tBody: _tBody,
      rows: () => rows.value,
      ghost: () => config.value.dnd?.renderItem,
      onReorder: (next) => props.onDnd?.(MergeVisibleOrder(props.data, rows.value, next)),
    });

    expose({
      get table() {
        return _table.value;
      },
      filterCleaner,
    } satisfies ITableExposed);

    // effects
    watch(
      () => props.pagination?.currentPage,
      (page) => {
        if (page) currentPage.value = page;
      },
    );
    watch(
      () => props.pagination?.perPage,
      (next) => {
        if (next) perPage.value = next;
      },
    );

    // Alt satırlar kendiliğinden açılacaksa her yeni veride açılır
    watch(
      [() => props.data, () => config.value.subrow?.openAutomatically],
      ([data, openAutomatically]) => {
        if (!openAutomatically) return;
        openRows.value = OpenAllSubrows(data, {
          trackBy: props.trackBy,
          selector: config.value.subrow?.selector ?? "subitems",
        });
      },
      { immediate: true },
    );

    // Silinen satır seçimde kalmasın, düzenlenen satırın yeni hali seçilsin. Sunucu modunda veri tek sayfadır
    watch(
      () => [...props.data],
      (data, previous) => {
        if (!hasSelection.value || config.value.isServerSide || !props.trackBy || selections.value.length === 0) return;

        const current = new Map(data.map((item) => [getRowKey(item), item]));
        const previousKeys = new Set(previous.map(getRowKey));
        const next = selections.value.flatMap((item) => {
          const key = getRowKey(item);
          const updated = current.get(key);
          return updated ? [updated] : previousKeys.has(key) ? [] : [item];
        });

        if (next.length !== selections.value.length || next.some((item, i) => item !== selections.value[i])) {
          setSelections(next);
        }
      },
    );

    onMounted(() => {
      loadColumns();
      if (config.value.isServerSide) emitSort();
      notifyValidation();
      emit("pdfColumnsChange", pdfColumns.value);
      measureColumns();

      watch(() => `${storageKey.value ?? ""}\0${props.title ?? ""}`, loadColumns);
      watch(columns, measureColumns, { flush: "post" });
      watch(
        () => pdfColumns.value.join("\0"),
        () => emit("pdfColumnsChange", pdfColumns.value),
      );
    });

    const renderGlobalSearch = () => {
      if (!config.value.globalSearch) return null;

      // variables
      const placeholder =
        (typeof config.value.globalSearch === "object" && config.value.globalSearch.placeholder) ||
        t("Table.Search.Global.Placeholder");

      return (
        <label class="global-search">
          <Icon icon="MagnifyingGlass" size={16} />
          <input
            ref={_globalSearch}
            type="search"
            value={globalText.value}
            placeholder={placeholder}
            aria-label={placeholder}
            autocomplete="off"
            onInput={(event: Event) => handleGlobalSearch((event.target as HTMLInputElement).value)}
          />
          {globalText.value ? (
            <button
              type="button"
              class="search-clear"
              aria-label={t("Table.Search.Clear")}
              onClick={() => {
                handleGlobalSearch("");
                _globalSearch.value?.focus();
              }}
            >
              <Icon icon="X" size={16} />
            </button>
          ) : null}
        </label>
      );
    };

    const renderTools = () => {
      // variables
      const hasColumnManager = config.value.columnManagement?.enabled !== false;
      if (!config.value.isSearchable && !hasColumnManager) return null;

      const searchCount = CountActiveSearches(search.params.value, VALUELESS_OPERATORS);

      return (
        <div class="tool-buttons">
          {config.value.isSearchable ? (
            <button
              key="search"
              type="button"
              class="tool-button"
              aria-label={t("Table.Search.Column.Toggle")}
              title={t("Table.Search.Column.Toggle")}
              aria-expanded={searchOpen.value}
              onClick={() => (searchOpen.value = !searchOpen.value)}
            >
              <Icon icon="MagnifyingGlass" size={16} />
              {searchCount > 0 ? (
                <span class="count" aria-hidden="true">
                  {searchCount}
                </span>
              ) : null}
            </button>
          ) : null}

          {hasColumnManager ? (
            <span key="columns">
              <button
                ref={_columnsButton}
                type="button"
                class={["tool-button", Object.values(visibility.value).includes(false) ? "has-hidden" : undefined]}
                aria-label={t("Table.Header.Extra.ColumnManager.Button.Text")}
                title={t("Table.Header.Extra.ColumnManager.Button.Text")}
                aria-haspopup="dialog"
                aria-expanded={columnsPopup.value !== null}
                onClick={(event: MouseEvent) => {
                  event.preventDefault();
                  event.stopPropagation();
                  columnsPopup.value =
                    columnsPopup.value || !_columnsButton.value
                      ? null
                      : PlaceTablePopup(_columnsButton.value.getBoundingClientRect(), COLUMNS_POPUP_WIDTH);
                }}
              >
                <Icon icon="Columns" size={16} />
              </button>
            </span>
          ) : null}
        </div>
      );
    };

    const renderHead = () => {
      // methods
      const renderLeadingCells = (style?: CSSProperties) => [
        props.onDnd ? (
          <th key="dnd" class="dnd-col sticky sticky-left" data-sticky-position="left" style={style} />
        ) : null,
        hasSelection.value ? (
          <th key="selection" class="selection-col sticky sticky-left" data-sticky-position="left" style={style}>
            {style ? (
              <Checkbox
                variant="filled"
                color="primary"
                modelValue={selectionState.value === "all"}
                indeterminate={selectionState.value === "some"}
                onUpdate:modelValue={handleSelectAll}
              />
            ) : null}
          </th>
        ) : null,
        hasSubrowColumn.value ? (
          <th key="subrow" class="subrow-col sticky sticky-left" data-sticky-position="left" style={style} />
        ) : null,
      ];

      return (
        <thead>
          {columnGroups.value ? (
            <GroupRow
              groups={columnGroups.value}
              hasDnd={Boolean(props.onDnd)}
              hasSelection={hasSelection.value}
              hasSubrow={hasSubrowColumn.value}
            />
          ) : null}

          <tr key="titles">
            {renderLeadingCells({ bottom: 0 })}
            <THeadCells
              columns={columns.value}
              config={config.value}
              sort={sort.value}
              isFilterable={isColumnFilterable}
              isFilterActive={isColumnFilterActive}
              sortLabel={(title) => t("Table.Sort.Label", title)}
              filterLabel={(title) => t("Table.Filter.Label", title)}
              onSort={handleSort}
              onFilter={handleFilterOpen}
            />
          </tr>

          {config.value.isSearchable ? (
            <tr
              key="search"
              class={["search-row", searchOpen.value ? "is-open" : undefined]}
              // Kapalı arama satırındaki alanlar klavyeyle ve ekran okuyucuyla erişilemez olur
              inert={!searchOpen.value}
            >
              {renderLeadingCells()}
              {columns.value.map((column, index) =>
                column.isShow === false ? null : (
                  <SearchCell
                    key={`column-search-${GetColumnId(column, index)}`}
                    column={column}
                    config={config.value}
                    search={search}
                    open={searchOpen.value}
                    onFilter={handleFilterOpen}
                    onFocusCell={handleScroll}
                  />
                ),
              )}
            </tr>
          ) : null}
        </thead>
      );
    };

    return () => {
      // variables
      const { title, description, pagination } = props;
      const extra = [SLOTS.Resolve(slots.extra as never, props.extra), SLOTS.Resolve(slots.default as never)].filter(
        (node) => node !== undefined && node !== null && node !== false,
      );
      const hasHeader = Boolean(
        title ||
        description ||
        extra.length > 0 ||
        props.actions ||
        config.value.globalSearch ||
        config.value.isSearchable,
      );

      return (
        <div
          ref={_wrapper}
          class={["har-table", "scroll", config.value.isStriped ? "is-striped" : undefined]}
          aria-labelledby={title ? titleId : undefined}
        >
          {hasHeader ? (
            <Header
              title={title}
              titleId={titleId}
              description={description}
              extra={extra.length > 0 ? extra : undefined}
              actions={actions.value}
              locale={config.value.locale}
              search={renderGlobalSearch()}
              tools={renderTools()}
              onCreated={() => nextTick(notifyValidation)}
            />
          ) : null}

          <div
            ref={_content}
            class="content"
            style={{ maxHeight: STYLE.ToLength(config.value.scroll?.maxHeight) }}
            onScroll={handleScroll}
          >
            <table ref={_table}>
              {renderHead()}
              <tbody ref={_tBody} {...(props.onDnd ? dndEvents : {})}>
                <TBody
                  rows={rows.value}
                  columns={columns.value}
                  config={config.value}
                  columnNumber={columnNumber.value}
                  openRows={openRows.value}
                  hasSelection={hasSelection.value}
                  draggable={Boolean(props.onDnd)}
                  trackBy={props.trackBy}
                  isSelected={(item) => selectedKeys.value.has(getRowKey(item))}
                  selectionDisabled={props.selectionDisabled}
                  rowBackgroundColor={props.rowBackgroundColor}
                  cells={{ ...slots }}
                  onSelect={handleSelect}
                  onToggle={(key) => (openRows.value = { ...openRows.value, [key]: !openRows.value[key] })}
                  onEditable={props.onEditable}
                  onRowClick={props.onRowClick}
                />
              </tbody>
            </table>
          </div>

          <FilterPopup
            open={filter.value !== null}
            coordinate={{ x: filter.value?.x ?? 0, y: filter.value?.y ?? 0 }}
            label={t("Table.Filters.Popup.Label")}
            content={() => _content.value}
            trigger={() => _filterTrigger}
            onClose={() => (filter.value = null)}
          >
            {() =>
              filter.value ? (
                <FilterContent
                  key={GetColumnId(filter.value.column, 0)}
                  column={filter.value.column}
                  dataType={filter.value.dataType}
                  config={config.value}
                  search={search}
                />
              ) : null
            }
          </FilterPopup>

          {config.value.columnManagement?.enabled !== false ? (
            <ColumnsPopup
              open={columnsPopup.value !== null}
              coordinate={columnsPopup.value ?? { x: 0, y: 0 }}
              columns={orderedColumns.value}
              visibility={visibility.value}
              pdf={pdf.value}
              config={config.value}
              content={() => _content.value}
              trigger={() => _columnsButton.value}
              onClose={() => (columnsPopup.value = null)}
              onVisibilityChange={handleVisibilityChange}
              onOrderChange={handleOrderChange}
              onPdfChange={handlePdfChange}
            />
          ) : null}

          <div class="footer">
            {pagination ? (
              <Pagination
                totalRecords={totalRecords.value}
                modelValue={currentPage.value}
                perPage={perPage.value}
                locale={config.value.locale}
                showFirstLast={false}
                onChange={(page, size) => {
                  currentPage.value = page;
                  perPage.value = size;
                  pagination.onChange?.(page, size);
                }}
              />
            ) : (
              <span>
                {t(
                  "Table.Pagination.Information.Text",
                  totalRecords.value === 0 ? 0 : 1,
                  totalRecords.value,
                  totalRecords.value,
                )}
              </span>
            )}
          </div>
        </div>
      );
    };
  },
  {
    name: "Table",
    props: {
      trackBy: null,
      title: null,
      description: null,
      extra: null,
      data: { type: Array as unknown as () => Row[], default: () => [] },
      columns: { type: Array as unknown as () => Column[], default: () => [] },
      actions: null,
      rowBackgroundColor: null,
      selections: null,
      "onUpdate:selections": null,
      selectionDisabled: null,
      onEditable: null,
      onDnd: null,
      onRowClick: null,
      pagination: null,
      config: null,
    },
    emits: {
      sortedParams: (_params: Sort<Row>[], _query: string) => true,
      searchedParams: (_params: SearchedParam | null, _query: string, _operator?: FilterOperator) => true,
      pdfColumnsChange: (_pdfColumns: string[]) => true,
    },
    slots: Object as SlotsType<ITableSlots<Row>>,
  },
);

const Table = TableBase as unknown as <T extends object>(
  props: GenericProps<IProps<T>>,
  context?: GenericContext<ITableSlots<T>>,
) => GenericInstance<IProps<T>, ITableSlots<T>>;

export default Table;
