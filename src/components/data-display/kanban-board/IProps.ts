import type { HTMLAttributes, VNodeChild } from "vue";
import type { KanbanBoardColumnProps } from "../../../libs/infrastructure/types";

export type Config<T extends object> = {
  locale?: Intl.LocalesArgument;
  /** Verilirse pano ekranın kalan yüksekliğini doldurur; `bottom` altta bırakılacak boşluktur. */
  safeAreaOffset?: { top?: number; right?: number; bottom?: number; left?: number };
  /** `@lazy-load` ile istenen kayıt sayısı. Varsayılan: 10. */
  perPage?: number;
  filter?: {
    keys: (item: T) => { key: keyof T; name: string; value: string; type: "select" | "date" }[];
  };
};

/** Etkin filtreler: arama metni `keyword`, tarih alanları `{ from, to }`, seçim alanları dizi olarak gelir. */
export type KanbanBoardQuery = Record<string, unknown>;

interface IProps<T extends object, TColumnProperties> extends Omit<HTMLAttributes, "onChange"> {
  trackBy: (item: T) => string;
  columns: KanbanBoardColumnProps<T, TColumnProperties>[];
  onChange?: (item: T, columnKey: string, columnProperties: TColumnProperties, hoverIndex: number) => void;
  /** Filtre yokken `query` null gelir. */
  onLazyLoad?: (query: KanbanBoardQuery | null, perPage: number, currentPage: number) => void;
  loading?: boolean;
  config?: Config<T>;
}

export interface IKanbanBoardSlots<T, TColumnProperties> {
  item?: (scope: { item: T; index: number; column: KanbanBoardColumnProps<T, TColumnProperties> }) => VNodeChild;
}

export default IProps;
