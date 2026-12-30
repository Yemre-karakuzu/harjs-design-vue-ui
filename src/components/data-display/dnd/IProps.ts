import type { HTMLAttributes, VNodeChild } from "vue";
import type { Color } from "../../../libs/infrastructure/types";

export type Config = {
  /** Tutamacı gösterir. Varsayılan: true. */
  handle?: boolean;
  /** Sürükleme yalnız tutamaçtan başlar. Varsayılan: true (`handle` açıkken). */
  handleOnly?: boolean;
  /** Yer tutucu, tutamaç ve bırakma vurgusunun rengi. Varsayılan: `blue`. */
  color?: Color;
};

interface IProps<T> extends Omit<HTMLAttributes, "color"> {
  /** Controlled (`v-model:data`) liste. */
  data: T[];
  "onUpdate:data"?: (data: T[]) => void;
  /** Öğenin görünümü; `item` slot'u verilirse o kullanılır. */
  renderItem?: (item: T, index: number) => VNodeChild;
  /** Kararlı anahtar; verilmezse öğenin sırası kullanılır. */
  itemKey?: (item: T, index: number) => string | number;
  /** Listeler arası taşımada (Kanban) sütun kimliği. Aynı listede sıralama için gerekmez. */
  columnKey?: string;
  disabled?: boolean;
  config?: Config;
}

export interface IDnDSlots<T> {
  item?: (scope: { item: T; index: number }) => VNodeChild;
}

export default IProps;
