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

interface IProps extends HTMLAttributes {
  data: NavigationMenuProps[];
  variant?: MenuItemVariants;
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
