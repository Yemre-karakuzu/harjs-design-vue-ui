import type { VNode } from "vue";
import type { TabProps } from "../../../libs/infrastructure/types";

export type TabsVariant = "underline" | "pill" | "segmented" | "folder" | "minimal";
export type TabsOrientation = "horizontal" | "vertical";

interface IProps {
  /**
   * Seçili sekme, `v-model` verilmediğinde `sessionStorage` içinde sayfa yolu ve bu adla saklanır.
   */
  name: string;
  tabs: TabProps[];
  /** Controlled (`v-model`) seçili sekmenin sırası (0'dan başlar). */
  modelValue?: number;
  /** Uncontrolled başlangıç sekmesi; saklanan bir değer varsa o kullanılır. */
  defaultValue?: number;
  "onUpdate:modelValue"?: (currentTab: number) => void;
  variant?: TabsVariant;
  orientation?: TabsOrientation;
  /** `config.canBeClosed` açık bir sekmenin kapat düğmesine basıldığında. Listeden çıkarmak üst bileşene aittir. */
  onClose?: (closeTab: number) => void;
  config?: {
    locale?: Intl.LocalesArgument;
  };
}

export interface ITabsSlots {
  /** `content` verilmeyen sekmelerin içeriği. */
  default?: (scope: { tab: TabProps; index: number }) => VNode[];
}

export default IProps;
