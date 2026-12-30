import type { HTMLAttributes, VNode, VNodeChild } from "vue";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";
import type { Sizes } from "../../../libs/infrastructure/types";
import type ButtonProps from "../../form/button/IProps";
import type { TreeViewKey } from "./helpers";

export type { TreeViewKey };

export type TreeViewSize = Extract<Sizes, "xs" | "sm" | "md" | "lg">;

export interface ITreeViewRenderInfo<T> {
  /** Kardeşleri arasındaki sırası. */
  index: number;
  /** Kök öğe 0, her `subitems` seviyesi 1 artar. */
  level: number;
  group: boolean;
  expanded: boolean;
  /** Alt öğeleri `loadItems` ile yükleniyor. */
  loading: boolean;
  disabled: boolean;
  /** Seçili ya da (`config.checkbox` ile) işaretli; grupta bütün alt öğeler işaretliyse `true`. */
  selected: boolean;
  indeterminate: boolean;
  /** Altındaki en uç öğelerden seçili olanların sayısı. */
  selectedCount: number;
  /** Altındaki en uç öğelerin sayısı. */
  totalCount: number;
  /** Kökten öğeye kadar üst gruplar. */
  parents: T[];
}

/** Verilmeyen metinler `config.locale` dilinden gelir. */
export interface ITreeViewTexts {
  search?: string;
  expandAll?: string;
  collapseAll?: string;
  /** Ağaçta hiç öğe yokken gösterilir. */
  empty?: VNodeChild;
  /** Aramayla eşleşen öğe yokken gösterilir. */
  noResults?: VNodeChild;
  /** Açılan grubun alt öğesi yokken gösterilir. */
  groupEmpty?: VNodeChild;
  loadError?: string;
  retry?: string;
}

export interface ITreeViewConfig {
  /** Ağacın üstündeki başlık; erişilebilir adı da buradan alınır. */
  title?: VNodeChild;
  search?: boolean;
  /** Tümünü aç/kapat düğmesi; nesne verilirse düğmenin görünümü değişir. */
  expandAll?: boolean | Pick<ButtonProps, "variant" | "color" | "border" | "size">;
  /** `row`: satıra tıklamak grubu açar. `icon`: grup yalnız ok ikonundan açılır. */
  expandOn?: "row" | "icon";
  /** Alt öğelerin girintisi. Girinti yoksa kılavuz çizgisi de çizilmez. */
  indent?: boolean;
  /** Açık grubun altındaki dikey kılavuz çizgisi. */
  guide?: boolean;
  animation?: boolean;
  /** `collapse` verilmezse açık grupta `expand` ikonu 90 derece döner. */
  icons?: Partial<Record<"expand" | "collapse" | "search", VNode>>;
  texts?: ITreeViewTexts;
  locale?: Intl.LocalesArgument;
}

export interface IMultiple<T> {
  multiple: true;
  /** Controlled (`v-model`). `config.checkbox` ile yalnız en uç öğelerin anahtarlarını taşır. */
  modelValue?: TreeViewKey[];
  "onUpdate:modelValue"?: (value: TreeViewKey[]) => void;
  /** Uncontrolled başlangıç değeri. */
  defaultValue?: TreeViewKey[];
  /** Seçimle birlikte öğeleri de verir (`@change`). */
  onChange?: (value: TreeViewKey[], items: T[]) => void;
  /** `checkbox`: satırlara checkbox ekler; grup işaretlenince alt öğeleri de işaretlenir. */
  config?: ITreeViewConfig & { checkbox?: boolean };
}

export interface ISingle<T> {
  multiple?: false;
  /** Controlled (`v-model`); seçim yoksa `null` verilir. */
  modelValue?: TreeViewKey | null;
  "onUpdate:modelValue"?: (value: TreeViewKey) => void;
  /** Uncontrolled başlangıç değeri. */
  defaultValue?: TreeViewKey | null;
  /** Seçimle birlikte öğeyi de verir (`@change`). */
  onChange?: (value: TreeViewKey, item: T) => void;
  config?: ITreeViewConfig & { checkbox?: false };
}

type Props<T extends object> = {
  /** İç içe öğeler `subitems` alanında verilir. */
  data: T[];
  itemKey: (item: T) => TreeViewKey;
  /** Öğenin görünümü; ikon ve metin birlikte dönebilir. `item` slot'u verilirse o kullanılır. */
  renderItem?: (item: T, info: ITreeViewRenderInfo<T>) => VNodeChild;
  size?: TreeViewSize;
  /** Controlled (`v-model:expanded`): açık grupların anahtarları. */
  expanded?: TreeViewKey[];
  "onUpdate:expanded"?: (expanded: TreeViewKey[]) => void;
  /** Uncontrolled başlangıç değeri; `true` bütün grupları açar. */
  defaultExpanded?: boolean | TreeViewKey[];
  /** Alt öğeleri sonradan yüklenecek gruplar. `loadItems` ile birlikte kullanılır. */
  itemLazy?: (item: T) => boolean;
  /** Grup ilk açıldığında çağrılır; sonucu bileşen saklar. */
  loadItems?: (item: T) => Promise<T[]>;
  /** Seçilemeyen öğeler. Devre dışı grubun alt öğeleri de devre dışıdır. */
  itemDisabled?: (item: T) => boolean;
  /** Aramada kullanılacak metin. Verilmezse öğenin düz metin ve sayı alanları aranır. */
  searchText?: (item: T) => string;
} & (IMultiple<T> | ISingle<T>) &
  IVariantProps<{ component: "tree-view" }> &
  IColorProps &
  IBorderProps &
  IDisabledProps &
  Omit<HTMLAttributes, "onChange" | "color">;

export interface ITreeViewSlots<T> {
  item?: (scope: { item: T } & ITreeViewRenderInfo<T>) => VNodeChild;
}

export default Props;
