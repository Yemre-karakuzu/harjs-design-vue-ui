import type { Config } from "../IProps";

export type DateRange = { from: Date | null; to: Date | null };
export type DateFiltersState = Record<string, DateRange>;
export type SelectFiltersState = Record<string, (string | null)[]>;
export type SelectedFiltersState = Record<string, Set<string | null>>;

export interface IFilterProps {
  dateFilters: DateFiltersState;
  selectFilters: SelectFiltersState;
  selectedFilters: SelectedFiltersState;
  config?: Config<object>;
  onSearch: (search: string) => void;
  onDateFiltersChange: (filters: DateFiltersState) => void;
  onSelectedFiltersChange: (filters: SelectedFiltersState) => void;
}

interface IOpenProps {
  openName: string | null;
  config?: Config<object>;
  onOpen: (name: string) => void;
}

export interface IDateFiltersProps extends IOpenProps {
  filters: DateFiltersState;
  onFiltersChange: (filters: DateFiltersState) => void;
}

export interface ISelectFiltersProps extends IOpenProps {
  filters: SelectFiltersState;
  selected: SelectedFiltersState;
  onSelectedChange: (selected: SelectedFiltersState) => void;
}
