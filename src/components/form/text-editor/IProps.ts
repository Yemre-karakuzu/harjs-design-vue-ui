import type { HTMLAttributes } from "vue";
import type {
  IBorderProps,
  IColorProps,
  IDisabledProps,
  IValidationProps,
  IVariantProps,
} from "../../../libs/infrastructure/types/IGlobalProps";
import type { Color } from "../../../libs/infrastructure/types";
import type { TextEditorTool } from "./helpers";

export type { TextEditorTool };

export interface ITextEditorList {
  render: {
    /** Öğede gösterilecek alanın adı. */
    display: string;
    items: object[];
  };
  /** Listeyi açan karakter. Varsayılan: "@". */
  triggerKey?: string;
  color?: Color;
}

interface IProps
  extends
    IValidationProps,
    IColorProps,
    IDisabledProps,
    IVariantProps<{ component: "text-editor" }>,
    IBorderProps,
    Omit<HTMLAttributes, "color"> {
  name?: string;
  /** Controlled (`v-model`) HTML; boş içerikte boş metin. */
  modelValue?: string;
  "onUpdate:modelValue"?: (value: string) => void;
  /** Yazarken açılan öneri listesi; seçilen öğe metne etiket olarak eklenir. */
  dynamicList?: ITextEditorList;
  /** İçerikteki etiketlerin öğeleri değişince çalışır (`@tagged`). */
  onTagged?: (tagged: never) => void;
  height?: number;
  placeholder?: string;
  /**
   * `true` varsayılan araçları gösterir, `false` araç çubuğunu gizler.
   * Dizi verilirse yalnızca listedeki araçlar, verilen sırayla görünür; `"divider"` ayırıcı ekler.
   * @default true
   */
  toolbar?: boolean | TextEditorTool[];
  config?: {
    /** Karakter sayacı. `max` aşılınca sayaç kırmızıya döner, yazma engellenmez. */
    counter?: boolean | { max?: number };
    locale?: Intl.LocalesArgument;
  };
}

export default IProps;
