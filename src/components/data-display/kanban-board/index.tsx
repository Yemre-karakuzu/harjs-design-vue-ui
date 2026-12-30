import {
  computed,
  defineComponent,
  mergeProps,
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
import type { IKanbanBoardSlots, KanbanBoardQuery } from "./IProps";
import type { DateFiltersState, SelectFiltersState, SelectedFiltersState } from "./filter/types";
import "../../../assets/css/components/data-display/kanban-board/styles.css";
import type { KanbanBoardColumnProps } from "../../../libs/infrastructure/types";
import type {
  GenericContext,
  GenericInstance,
  GenericProps,
} from "../../../libs/infrastructure/types/IGenericComponent";
import DnD from "../dnd";
import { Icon } from "../../icons";
import Filter from "./filter";
import {
  collectFilterMeta,
  columnsSignature,
  findMovedItem,
  mergeSelectFilters,
  normalizeHex,
  parseDragItem,
} from "./helpers";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IKanbanBoardLocale from "../../../libs/core/application/locales/kanban-board/IKanbanBoardLocale";
import KanbanBoardTR from "../../../libs/core/application/locales/kanban-board/tr";
import KanbanBoardEN from "../../../libs/core/application/locales/kanban-board/en";

type Board = KanbanBoardColumnProps<object, unknown>;

const DROP_TARGET = "is-drop-target";
const DEFAULT_PER_PAGE = 10;
/** Sürüklerken panonun kenarına bu kadar yaklaşılınca yatay kaydırma başlar. */
const EDGE_THRESHOLD = 100;

const KanbanBoardBase = defineComponent(
  (props: IProps<object, unknown>, { attrs, emit, slots }) => {
    // refs
    const _board = ref<HTMLDivElement | null>(null);
    let _hover: { columnKey: string; index: number } | null = null;
    let _scrollInterval: ReturnType<typeof setInterval> | undefined;
    let _scrollFrame: number | null = null;
    let _scrollSpeed = 0;
    let _lastScrollTop: Record<string, number> = {};
    let _lastRequest = "";
    let _signature = "";
    let _filterKeyMap: Record<string, PropertyKey> = {};

    // states
    const boards = shallowRef<Board[]>([]);
    const boardOffsetTop = ref(0);
    const scrollNav = shallowRef({ left: false, right: false });
    const announcement = ref("");
    const currentPage = ref(1);
    // states -> Filters
    const search = ref("");
    const selectFilters = shallowRef<SelectFiltersState>({});
    const selectedFilters = shallowRef<SelectedFiltersState>({});
    const dateFilters = shallowRef<DateFiltersState>({});

    // hooks
    const boardId = useId();
    const { t } = useTranslation<IKanbanBoardLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: { ...KanbanBoardTR },
      en: { ...KanbanBoardEN },
    });

    // variables
    const filterSignature = computed(() =>
      JSON.stringify({
        search: search.value,
        selected: Object.entries(selectedFilters.value).map(([name, values]) => [name, [...values].sort()]),
        dates: dateFilters.value,
      }),
    );

    // methods
    const getQuery = (): KanbanBoardQuery | null => {
      const filters: KanbanBoardQuery = {};

      Object.entries(dateFilters.value).forEach(([name, range]) => {
        if (range.from || range.to) filters[String(_filterKeyMap[name] ?? name)] = { from: range.from, to: range.to };
      });
      Object.entries(selectedFilters.value).forEach(([name, values]) => {
        if (values.size > 0) filters[String(_filterKeyMap[name] ?? name)] = [...values];
      });

      if (!search.value && Object.keys(filters).length === 0) return null;

      return { keyword: search.value, ...filters };
    };

    const updateScrollNav = () => {
      const element = _board.value;
      if (!element) return;

      const left = element.scrollLeft > 8;
      const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 8;
      if (scrollNav.value.left !== left || scrollNav.value.right !== right) scrollNav.value = { left, right };
    };

    const measureBoard = () => {
      if (!_board.value) return;

      boardOffsetTop.value = _board.value.getBoundingClientRect().top;
      updateScrollNav();
    };

    const stopNavScroll = () => {
      clearInterval(_scrollInterval);
      _scrollInterval = undefined;
    };

    const startNavScroll = (direction: "left" | "right") => {
      stopNavScroll();

      _scrollInterval = setInterval(() => {
        if (!_board.value) return;
        _board.value.scrollLeft += direction === "left" ? -10 : 10;
        updateScrollNav();
      }, 16);
    };

    const stopEdgeScroll = () => {
      if (_scrollFrame !== null) cancelAnimationFrame(_scrollFrame);
      _scrollFrame = null;
      _scrollSpeed = 0;
    };

    const scrollLoop = () => {
      if (!_board.value || _scrollSpeed === 0) {
        _scrollFrame = null;
        return;
      }

      _board.value.scrollLeft += _scrollSpeed;
      _scrollFrame = requestAnimationFrame(scrollLoop);
    };

    const clearDropTargets = () => {
      _board.value?.querySelectorAll(`.${DROP_TARGET}`).forEach((node) => node.classList.remove(DROP_TARGET));
    };

    const handleBoardDragOver = (event: DragEvent) => {
      event.preventDefault();
      if (!_board.value) return;

      const rect = _board.value.getBoundingClientRect();
      const fromLeft = event.clientX - rect.left;
      const fromRight = rect.right - event.clientX;

      if (fromLeft < EDGE_THRESHOLD) _scrollSpeed = -Math.max(1, (EDGE_THRESHOLD - fromLeft) / 2);
      else if (fromRight < EDGE_THRESHOLD) _scrollSpeed = Math.max(1, (EDGE_THRESHOLD - fromRight) / 2);
      else {
        stopEdgeScroll();
        return;
      }

      _scrollFrame ??= requestAnimationFrame(scrollLoop);
    };

    const handleBoardDragLeave = (event: DragEvent) => {
      if (event.relatedTarget instanceof Node && _board.value?.contains(event.relatedTarget)) return;

      stopEdgeScroll();
      clearDropTargets();
    };

    const handleDragEnd = () => {
      stopEdgeScroll();
      clearDropTargets();
    };

    const handleColumnDragOver = (event: DragEvent, column: Board) => {
      event.preventDefault();
      if (_hover?.columnKey === column.key) return;

      _hover = { columnKey: column.key, index: column.items.length };
    };

    const handleItemDragOver = (event: DragEvent, column: Board, index: number) => {
      event.preventDefault();

      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const isBelow = event.clientY > rect.top + rect.height / 2;
      _hover = { columnKey: column.key, index: isBelow ? index + 1 : index };
    };

    const handleItemsDragOver = (event: DragEvent) => {
      event.preventDefault();

      const items = event.currentTarget as HTMLElement;
      items.classList.add(DROP_TARGET);
      items.parentElement?.classList.add(DROP_TARGET);
    };

    const handleItemsDragLeave = (event: DragEvent) => {
      event.preventDefault();

      const items = event.currentTarget as HTMLElement;
      const rect = items.getBoundingClientRect();
      const { clientX, clientY } = event;
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) return;

      items.classList.remove(DROP_TARGET);
      items.parentElement?.classList.remove(DROP_TARGET);
    };

    const handleDrop = (event: DragEvent, toColumn: string) => {
      event.preventDefault();
      clearDropTargets();

      const hover = _hover;
      _hover = null;
      if (!event.dataTransfer) return;

      const { item: draggedItem, fromColumn } = parseDragItem<object>(event.dataTransfer);
      document.querySelectorAll("[data-id='placeholder']").forEach((node) => node.remove());

      const fromBoard = boards.value.find((board) => board.key === fromColumn);
      const toBoard = boards.value.find((board) => board.key === toColumn);
      if (!draggedItem || !fromBoard || !toBoard || fromBoard === toBoard) return;

      const id = props.trackBy(draggedItem);
      const item = fromBoard.items.find((entry) => props.trackBy(entry) === id) ?? draggedItem;
      const index = hover?.columnKey === toColumn ? Math.min(hover.index, toBoard.items.length) : toBoard.items.length;

      boards.value = boards.value.map((board) => {
        if (board === fromBoard) return { ...board, items: board.items.filter((entry) => props.trackBy(entry) !== id) };
        if (board === toBoard) return { ...board, items: board.items.toSpliced(index, 0, item) };
        return board;
      });
      emit("change", item, toBoard.key, toBoard.columnProperties, index);
      announcement.value = t("KanbanBoard.Announce.MovedTo").replace("{column}", toBoard.title);
    };

    const handleColumnReorder = (column: Board, items: object[]) => {
      const moved = findMovedItem(column.items, items, props.trackBy);
      if (!moved) return;

      boards.value = boards.value.map((board) => (board.key === column.key ? { ...board, items } : board));
      emit("change", moved.item, column.key, column.columnProperties, moved.index);
      announcement.value = t("KanbanBoard.Announce.Reordered").replace("{column}", column.title);
    };

    const handleColumnScroll = (event: Event, columnKey: string) => {
      if (props.loading) return;

      const { scrollTop, scrollHeight, clientHeight } = event.currentTarget as HTMLElement;
      const isScrollingDown = scrollTop > (_lastScrollTop[columnKey] ?? 0);
      _lastScrollTop[columnKey] = scrollTop;

      if (isScrollingDown && scrollHeight - scrollTop <= clientHeight + 16) currentPage.value++;
    };

    const requestPage = () => {
      const query = getQuery();
      const perPage = props.config?.perPage ?? DEFAULT_PER_PAGE;
      const request = JSON.stringify({ query, page: currentPage.value, perPage });
      if (_lastRequest === request) return;

      _lastRequest = request;
      emit("lazyLoad", query, perPage, currentPage.value);
    };

    // effects
    // Kolonlar değişince pano yenilenir. Kartların yeri dışarıda değişmediyse kullanıcının verdiği sıra korunur
    watch(
      () => props.columns.map((column) => ({ ...column, items: [...column.items] })),
      (columns) => {
        const signature = columnsSignature(columns, props.trackBy);
        const isSameOrder = _signature === signature && boards.value.length > 0;
        const items = new Map(columns.flatMap((column) => column.items.map((item) => [props.trackBy(item), item])));

        _signature = signature;
        boards.value = isSameOrder
          ? columns.map((column) => {
              const current = boards.value.find((board) => board.key === column.key);
              return {
                ...column,
                items: current?.items.map((item) => items.get(props.trackBy(item)) ?? item) ?? column.items,
              };
            })
          : columns;

        const meta = collectFilterMeta(columns, props.config?.filter?.keys);
        _filterKeyMap = { ..._filterKeyMap, ...meta.keyMap };
        selectFilters.value = mergeSelectFilters(selectFilters.value, meta.selectFilters);

        const names = meta.dateNames.filter((name) => !dateFilters.value[name]);
        if (names.length > 0) {
          dateFilters.value = {
            ...dateFilters.value,
            ...Object.fromEntries(names.map((name) => [name, { from: null, to: null }])),
          };
        }
      },
      { immediate: true },
    );

    // Filtre değişince ilk sayfaya ve listelerin başına dönülür
    watch(filterSignature, () => {
      currentPage.value = 1;
      _lastScrollTop = {};
      _board.value?.scrollTo({ left: 0, behavior: "smooth" });
      _board.value?.querySelectorAll(".column > .items").forEach((items) => (items.scrollTop = 0));
    });

    watch([filterSignature, currentPage, () => props.config?.perPage], requestPage);

    // Kartlar değişince panonun genişliği de değişebilir
    watch(boards, () => nextTick(updateScrollNav));

    onMounted(() => {
      requestPage();
      measureBoard();
      window.addEventListener("resize", measureBoard);
      window.addEventListener("scroll", measureBoard, true);
    });

    onBeforeUnmount(() => {
      window.removeEventListener("resize", measureBoard);
      window.removeEventListener("scroll", measureBoard, true);
      stopEdgeScroll();
      stopNavScroll();
    });

    const renderNav = (direction: "left" | "right") => {
      const visible = scrollNav.value[direction];

      return (
        <button
          type="button"
          class={[direction, visible ? "is-visible" : undefined]}
          aria-label={t(direction === "left" ? "KanbanBoard.Scroll.Previous" : "KanbanBoard.Scroll.Next")}
          disabled={!visible}
          onMousedown={() => startNavScroll(direction)}
          onMouseup={stopNavScroll}
          onMouseleave={stopNavScroll}
        >
          <Icon icon={direction === "left" ? "ArrowLeft" : "ArrowRight"} fill="currentColor" stroke="currentColor" />
        </button>
      );
    };

    const renderColumn = (column: Board) => {
      const titleId = `${boardId}-${column.key}-title`;
      const accent = normalizeHex(column.titleColor);
      const isEmpty = column.items.length === 0;

      return (
        <section
          key={column.key}
          class="column"
          aria-labelledby={titleId}
          style={accent ? { color: accent } : undefined}
          onDragover={(event: DragEvent) => handleColumnDragOver(event, column)}
          onDrop={(event: DragEvent) => handleDrop(event, column.key)}
        >
          <header class="header">
            <span class="accent" aria-hidden="true" />
            <h4 id={titleId}>{column.title}</h4>
            <span class="count">{column.items.length}</span>
            {column.description ? <p class="description">{column.description}</p> : null}
          </header>

          <div
            class="items"
            onScroll={(event: Event) => handleColumnScroll(event, column.key)}
            onDragover={handleItemsDragOver}
            onDragleave={handleItemsDragLeave}
          >
            {isEmpty && !props.loading ? <div class="empty">{t("KanbanBoard.Column.Empty")}</div> : null}

            {isEmpty && props.loading ? (
              <div class="skeletons" aria-hidden="true">
                <div class="skeleton" />
                <div class="skeleton" />
                <div class="skeleton" />
              </div>
            ) : (
              <DnD
                data={column.items}
                itemKey={(item) => props.trackBy(item)}
                columnKey={column.key}
                config={{ handle: false }}
                onUpdate:data={(items) => handleColumnReorder(column, items)}
              >
                {{
                  item: ({ item, index }: { item: object; index: number }) => (
                    <div class="item" onDragover={(event: DragEvent) => handleItemDragOver(event, column, index)}>
                      {slots.item ? slots.item({ item, index, column }) : column.renderItem?.(item, index)}
                    </div>
                  ),
                }}
              </DnD>
            )}

            {!isEmpty && props.loading ? (
              <div class="loading-more" aria-label={t("KanbanBoard.Column.Loading")}>
                <span class="spinner" />
              </div>
            ) : null}
          </div>
        </section>
      );
    };

    return () => {
      // variables
      const safeArea = props.config?.safeAreaOffset;

      return (
        <>
          {props.config?.filter ? (
            <Filter
              dateFilters={dateFilters.value}
              selectFilters={selectFilters.value}
              selectedFilters={selectedFilters.value}
              config={props.config}
              onSearch={(value) => (search.value = value)}
              onDateFiltersChange={(filters) => (dateFilters.value = filters)}
              onSelectedFiltersChange={(filters) => (selectedFilters.value = filters)}
            />
          ) : null}

          <div
            {...mergeProps(
              {
                class: "har-kanban-shell",
                style: safeArea
                  ? { height: `calc(100dvh - (${boardOffsetTop.value}px + ${safeArea.bottom ?? 0}px))` }
                  : undefined,
              },
              attrs,
            )}
          >
            <div class="nav">
              {renderNav("left")}
              {renderNav("right")}
            </div>

            <div
              ref={_board}
              class="har-kanban-board"
              role="region"
              aria-label={t("KanbanBoard.Board.Label")}
              aria-describedby={`${boardId}-hint`}
              aria-busy={props.loading || undefined}
              onScroll={updateScrollNav}
              onDragover={handleBoardDragOver}
              onDragleave={handleBoardDragLeave}
              onDragend={handleDragEnd}
              onDrop={handleDragEnd}
            >
              <div id={`${boardId}-hint`} class="live">
                {t("KanbanBoard.Board.Hint")}
              </div>
              <div class="live" aria-live="polite" aria-atomic="true">
                {announcement.value}
              </div>

              <div class="columns">{boards.value.map(renderColumn)}</div>
            </div>
          </div>
        </>
      );
    };
  },
  {
    name: "KanbanBoard",
    // Filtre satırı ve pano iki ayrı kök elemandır; nitelikler panoya gider
    inheritAttrs: false,
    props: {
      trackBy: { type: Function as unknown as () => (item: object) => string, required: true },
      columns: { type: Array as unknown as () => Board[], default: () => [] },
      loading: Boolean,
      config: null,
    },
    emits: {
      change: (_item: object, _columnKey: string, _columnProperties: unknown, _index: number) => true,
      lazyLoad: (_query: KanbanBoardQuery | null, _perPage: number, _currentPage: number) => true,
    },
    slots: Object as SlotsType<IKanbanBoardSlots<object, unknown>>,
  },
);

const KanbanBoard = KanbanBoardBase as unknown as <T extends object, TColumnProperties = unknown>(
  props: GenericProps<IProps<T, TColumnProperties>>,
  context?: GenericContext<IKanbanBoardSlots<T, TColumnProperties>>,
) => GenericInstance<IProps<T, TColumnProperties>, IKanbanBoardSlots<T, TColumnProperties>>;

export default KanbanBoard;
