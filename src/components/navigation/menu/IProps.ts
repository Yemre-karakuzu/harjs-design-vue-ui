import type { HTMLAttributes } from "vue";
import type { MenuItemVariants, NavigationMenuProps } from "../../../libs/infrastructure/types";

export interface IMenuItemProps {
  item: NavigationMenuProps;
  openMenus: string[];
  selectedKey: string | null;
  isMenuLocked: boolean;
  focusable: boolean;
  idPrefix: string;
  /** Bileşen olayı değil, iç içe öğelere aynen aktarılan fonksiyondur. */
  activate: (item: NavigationMenuProps) => void;
}

interface IProps extends Omit<HTMLAttributes, "onSelect"> {
  data: NavigationMenuProps[];
  variant?: MenuItemVariants;
  /** Grup dışındaki bir öğe seçilince (`@select`) çalışır; zaten seçili olan öğe de bildirilir. */
  onSelect?: (item: NavigationMenuProps) => void;
  theme?: {
    textColor?: string;
    iconColor?: string;
    hover?: {
      backgroundColor?: string;
      textColor?: string;
    };
    selected?: {
      color?: string;
      backgroundColor?: string;
      ringColor?: string;
    };
  };
}

export default IProps;
