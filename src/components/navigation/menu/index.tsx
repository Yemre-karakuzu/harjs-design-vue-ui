import { computed, defineComponent, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import type { CSSProperties } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/navigation/menu/styles.css";
import MenuItem from "./MenuItem";
import { findMenuPath, menuKey } from "./helpers";
import { readMenuLocked, readSelectedMenuKey, writeSessionItem } from "./storage";
import { useLayoutSider } from "../../layout/layout/context";
import type { NavigationMenuProps } from "../../../libs/infrastructure/types";
import { DispatchEvent, SessionStorage } from "../../../libs/infrastructure/shared/Enums";
import STYLE from "../../../libs/infrastructure/shared/STYLE";

const getThemeVars = (theme: IProps["theme"]): CSSProperties =>
  STYLE.Compact({
    "--menu-color": theme?.textColor,
    "--menu-icon-color": theme?.iconColor,
    "--menu-hover-bg": theme?.hover?.backgroundColor,
    "--menu-hover-color": theme?.hover?.textColor,
    "--selected-icon-color": theme?.selected?.color,
    "--selected-icon-bg-color": theme?.selected?.backgroundColor,
    "--selected-icon-ring-color": theme?.selected?.ringColor,
    "--selected-icon-bg-color-rgb": theme?.selected?.ringColor,
  } as CSSProperties);

const Menu = defineComponent(
  (props: IProps, { emit }) => {
    // states
    const openMenus = ref<string[]>([]);
    const selectedKey = ref<string | null>(null);
    const storedLocked = ref(true);

    // hooks
    const id = useId();
    const sider = useLayoutSider();

    // variables
    /** Metinler görünür ve gruplar açılabilir; daraltılmış Sider içinde yalnızca ikonlar kalır. */
    const isMenuLocked = computed(() => {
      if (props.variant === "horizontal") return true;
      return sider?.hasSider ? sider.expanded : storedLocked.value;
    });

    // methods
    const syncSelection = (openPath: boolean) => {
      const stored = readSelectedMenuKey();
      const path = stored ? findMenuPath(stored, props.data) : null;
      selectedKey.value = path ? stored : null;
      if (path && openPath) openMenus.value = path;
    };

    const activate = (item: NavigationMenuProps) => {
      const key = menuKey(item.key);

      if (item.type !== "group") {
        selectedKey.value = key;
        writeSessionItem(SessionStorage.SelectedMenuItem, key);
        emit("select", item);
        // Mobilde Sider sayfanın üstünü kaplar; seçilen sayfa görünsün diye kapanır
        sider?.closeOverlay();
        return;
      }

      // Kilitli değilken grup öğesinin açılmasına izin verme...
      if (!isMenuLocked.value) return;

      openMenus.value = openMenus.value.includes(key)
        ? openMenus.value.filter((entry) => entry !== key)
        : [...(findMenuPath(key, props.data) ?? []), key];
    };

    // effects
    // Seçim ve kilit durumu sessionStorage'da durur; sunucuda bilinemediği için ilk render'dan sonra okunur
    onMounted(() => {
      const handleSelection = () => syncSelection(false);
      const handleLock = () => {
        storedLocked.value = readMenuLocked();
      };

      syncSelection(true);
      handleLock();
      window.addEventListener(DispatchEvent.SelectedMenuItem, handleSelection);
      window.addEventListener(DispatchEvent.MenuLock, handleLock);

      onBeforeUnmount(() => {
        window.removeEventListener(DispatchEvent.SelectedMenuItem, handleSelection);
        window.removeEventListener(DispatchEvent.MenuLock, handleLock);
      });
    });

    watch(
      () => props.data,
      () => syncSelection(true),
    );

    return () => (
      <nav class={["har-menu", props.variant]} style={getThemeVars(props.theme)}>
        <ul>
          {props.data.map((item, index) => (
            <MenuItem
              key={item.key ?? `menu-${index}`}
              item={item}
              openMenus={openMenus.value}
              selectedKey={selectedKey.value}
              isMenuLocked={isMenuLocked.value}
              focusable
              idPrefix={id}
              activate={activate}
            />
          ))}
        </ul>
      </nav>
    );
  },
  {
    name: "Menu",
    props: {
      data: { type: Array, default: () => [] },
      variant: { default: "vertical" },
      theme: null,
    },
    emits: { select: (_item: NavigationMenuProps) => true },
  },
);

export default Menu;
