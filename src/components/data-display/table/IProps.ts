import type { CSSProperties, HTMLAttributes, VNode, VNodeChild } from "vue";
import type { FilterOperator } from "../../../libs/infrastructure/shared/Enums";
import type { Errors, MimeTypes, TableColumnProps } from "../../../libs/infrastructure/types";
import type { DateRangeValue } from "../../form/date-picker/Props";

export type Operator =
  | "Contains"
  | "DoesNotContains"
  | "Equals"
  | "DoesNotEquals"
  | "BeginsWith"
  | "EndsWith"
  | "Blank"
  | "NotBlank"
  | "Between";

/** Sayısal kolon filtresi: boş bırakılan uç sınır uygulanmaz. */
export type NumberRangeValue = { min?: number; max?: number };

export type FilterValue = {
  value: string | number | boolean | DateRangeValue | NumberRangeValue;
  operator: FilterOperator;
};

export type ActionAppearance = "icon" | "labeled";

export type Actions = {
  /** `"icon"` yalnız ikon ve ipucu gösterir; `"labeled"` düğmede metni de gösterir (varsayılan). */
  appearance?: ActionAppearance;
  import?: ImportActionType;
  export?: ExportActionType;
  create?: CreateActionType;
  delete?: DeleteActionType;
};
export type Sort<T> = { key: keyof T; direction: "asc" | "desc" | null };
export type SearchedParam = { [key: string]: FilterValue | FilterValue[] };

export type Config<T extends object> = {
  locale?: Intl.LocalesArgument;
  /** Arama, sıralama ve sayfalama sunucuda yapılır; tablo yalnız olayları bildirir. */
  isServerSide?: boolean;
  /** Başlıkları sıralama düğmesine çevirir. */
  isProperties?: boolean;
  /** Başlıktaki arama ikonuyla açılan sütun arama satırını ve sütun filtrelerini etkinleştirir. */
  isSearchable?: boolean;
  /** Araç çubuğunda tüm görünen sütunlarda arayan genel arama alanı. Sunucu modunda yalnız onChange çağrılır. */
  globalSearch?: boolean | { placeholder?: string; onChange?: (text: string) => void };
  /** Satırları dönüşümlü zeminle gösterir. */
  isStriped?: boolean;
  scroll?: {
    maxHeight: string | number;
  };
  subrow?: {
    openAutomatically?: boolean;
    /** Alt satırların bulunduğu alan. Varsayılan: `subitems`. */
    selector?: string;
    button?: boolean;
    /** Alt satırlar yerine tek hücrede çizilen içerik; `subrow` slot'u verilirse o kullanılır. */
    render?: {
      styles?: CSSProperties;
      element?: (parentItem: T, subItems: unknown) => VNodeChild;
    };
  };
  dnd?: {
    /** Sürüklerken imlecin yanında görünen kutu. */
    renderItem?: VNode;
  };
  isTreeView?: boolean;
  validation?: {
    /** `alan_satırAnahtarı` biçiminde hata metinleri (`useValidation`). */
    errors: Errors<T>;
    /** Denetlenecek satırlar: seçim açıksa seçilenler, değilse tümü. Her satıra `trackByValue` eklenir. */
    getChangeData?: (items: T[]) => void;
  };
  columnManagement?: {
    enabled?: boolean;
    storageKey?: string;
    /** `false` ise sütun yöneticisinde PDF seçimi gösterilmez. Varsayılan: `true`. */
    pdfExport?: boolean;
  };
};

type ImportActionType = {
  title?: string;
  message?: string;
  text?: string;
  buttonText?: string;
  allowedTypes?: MimeTypes[];
  prefixItem?: VNodeChild;
  suffixItem?: VNodeChild;
  onClick: (formData: FormData | undefined, files: File[], base64: string[]) => void;
};

type ExportActionType = {
  title?: string;
  message?: string;
  text?: string;
  content?: VNodeChild;
  /** Onaylanınca seçili PDF sütunlarının anahtarlarıyla çalışır. */
  onClick: (payload?: { pdfColumns: string[] }) => void;
};

type CreateActionType = {
  text?: string;
  onClick: (event: MouseEvent) => void;
};

type DeleteActionType = {
  title?: string;
  message?: string;
  text?: string;
  onClick: () => void;
};

interface IProps<T extends object> extends Omit<HTMLAttributes, "title"> {
  /** Satırın kararlı anahtarı. Seçim, düzenleme ve alt satırlar için verilmelidir. */
  trackBy?: (item: T) => string;
  title?: string;
  description?: string;
  /** Araç çubuğunun sol bölümü; `extra` slot'u verilirse o kullanılır. */
  extra?: VNodeChild;
  data: T[];
  columns: TableColumnProps<T>[];
  actions?: Actions;
  rowBackgroundColor?: (item: T) => string;
  /** Seçili satırlar (`v-model:selections`). Verilince seçim sütunu görünür. */
  selections?: T[];
  "onUpdate:selections"?: (items: T[]) => void;
  selectionDisabled?: (item: T) => boolean;
  /** Sunucu modunda sıralama değişince ve ilk açılışta çalışır. */
  onSortedParams?: (params: Sort<T>[], query: string) => void;
  /** Sunucu modunda arama ya da filtre değişince ve ilk açılışta çalışır. */
  onSearchedParams?: (params: SearchedParam | null, query: string, operator?: FilterOperator) => void;
  onPdfColumnsChange?: (pdfColumns: string[]) => void;
  /** Verilince `editable` sütunlar düzenlenebilir; satırın yeni hali ve değişen alan bildirilir. */
  onEditable?: (item: T, trackByValue: string, currentKey?: keyof T | null) => void;
  /** Verilince (`@dnd`) satırlar sürüklenebilir; satırlar yeni sırasıyla bildirilir. */
  onDnd?: (items: T[]) => void;
  /**
   * Veri satırına tıklanınca ya da satır odaktayken Enter ve boşlukla çalışır.
   * Satırdaki kontroller (seçim, açma, düzenleme, bağlantı, düğme) onu çalıştırmaz.
   */
  onRowClick?: (item: T, event: MouseEvent | KeyboardEvent) => void;
  pagination?: {
    totalRecords: number;
    perPage: number;
    currentPage?: number;
    onChange?: (currentPage: number, perPage: number) => void;
  };
  config?: Config<T>;
}

/** `cell-<anahtar>` slot'u o sütunun hücrelerini, `subrow` slot'u açılan satırın içeriğini çizer. */
export interface ITableSlots<T> {
  /** Araç çubuğunun sol bölümüne eklenir. */
  default?: () => VNodeChild;
  extra?: () => VNodeChild;
  subrow?: (scope: { item: T; items: unknown }) => VNodeChild;
  [name: `cell-${string}`]: ((scope: { item: T; value: unknown; index: number }) => VNodeChild) | undefined;
}

/** Template ref ile erişilenler. */
export interface ITableExposed {
  table: HTMLTableElement | null;
  /** Tüm arama ve filtreleri temizler. */
  filterCleaner: () => void;
}

/** Alt parçaların ortak satır tipi; dışa açılan tip `index.tsx` dosyasında geri verilir. */
export type Row = Record<string, unknown>;
export type Column = TableColumnProps<Row>;

export default IProps;
