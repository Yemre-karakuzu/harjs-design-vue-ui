import type { HTMLAttributes } from "vue";

interface IProps extends Omit<HTMLAttributes, "onChange"> {
  /** Controlled (`v-model`) sayfa; 1'den başlar. React'teki `currentPage`. */
  modelValue: number;
  "onUpdate:modelValue"?: (page: number) => void;
  /** Sayfa boyutu (`v-model:perPage`). Verilmezse `ConfigProvider` değeri kullanılır. */
  perPage?: number;
  "onUpdate:perPage"?: (perPage: number) => void;
  /** Sayfa ya da sayfa boyutu değişince ikisini birlikte bildirir (`@change`); veri çekmek için uygundur. */
  onChange?: (page: number, perPage: number) => void;
  totalRecords: number;
  locale?: Intl.LocalesArgument;
  showTotal?: boolean;
  showQuickJumper?: boolean;
  /** İlk ve son sayfa düğmelerini gösterir. */
  showFirstLast?: boolean;
  loading?: boolean;
}

export default IProps;
