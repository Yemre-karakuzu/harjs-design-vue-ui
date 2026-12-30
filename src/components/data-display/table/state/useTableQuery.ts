import { computed } from "vue";
import type { Column, Row, SearchedParam, Sort } from "../IProps";
import { DeepSearch, SortRows } from "../filter/query";

type Options = {
  data: () => Row[];
  columns: () => Column[];
  search: () => SearchedParam | null;
  sort: () => Sort<Row>[];
  isServerSide: () => boolean;
  pagination: () => { totalRecords: number } | undefined;
  currentPage: () => number;
  perPage: () => number;
};

/** Ekrana çizilecek satırlar. Sunucu modunda veri olduğu gibi kalır. */
const useTableQuery = (options: Options) => {
  // variables
  const filtered = computed(() => {
    const search = options.search();
    if (options.isServerSide() || !search || Object.keys(search).length === 0) return options.data();
    return options.data().filter((item) => DeepSearch(item, search, options.columns()));
  });

  const sorted = computed(() =>
    options.isServerSide() ? filtered.value : SortRows(filtered.value, options.sort(), options.columns()),
  );

  const totalRecords = computed(() =>
    options.isServerSide() ? (options.pagination()?.totalRecords ?? options.data().length) : sorted.value.length,
  );

  const rows = computed(() => {
    if (!options.pagination() || options.isServerSide()) return sorted.value;

    // Satır silinince son sayfa boşalabilir; Pagination gibi var olan son sayfa gösterilir
    const perPage = options.perPage();
    const pageCount = Math.max(1, Math.ceil(sorted.value.length / perPage));
    const start = (Math.min(Math.max(options.currentPage(), 1), pageCount) - 1) * perPage;
    return sorted.value.slice(start, start + perPage);
  });

  return { rows, totalRecords };
};

export default useTableQuery;
