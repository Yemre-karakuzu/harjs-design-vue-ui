import type { Option } from "../../../libs/infrastructure/types";

export const isSameOption = (a: Option, b: Option): boolean => a.value === b.value && a.text === b.text;

export const hasOption = (options: Option[], option: Option): boolean =>
  options.some((item) => isSameOption(item, option));

export const filterOptions = (options: Option[] | undefined, searchText: string): Option[] =>
  (options ?? []).filter((option) => option.text.toLowerCase().includes(searchText.toLowerCase()));

/** Seçiliyse çıkarır, değilse sona ekler. */
export const toggleOption = (selected: Option[], option: Option): Option[] =>
  hasOption(selected, option) ? selected.filter((item) => !isSameOption(item, option)) : [...selected, option];

/** Görünen seçeneklerin hepsi seçiliyse çıkarır, değilse eksikleri ekler; listede görünmeyen seçimler korunur. */
export const toggleOptions = (selected: Option[], visible: Option[]): Option[] =>
  visible.every((option) => hasOption(selected, option))
    ? selected.filter((item) => !hasOption(visible, item))
    : [...selected, ...visible.filter((option) => !hasOption(selected, option))];
