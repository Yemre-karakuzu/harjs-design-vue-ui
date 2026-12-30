import { cloneVNode, ref, useId, watch } from "vue";
import type { Ref, VNode } from "vue";
import SLOTS from "../../../../libs/infrastructure/shared/SLOTS";
import { menuPosition, nextMenuIndex } from "./helpers";

// Caner: menü tetikleyicinin 6px altında (ya da üstünde) açılır.
const MENU_GAP = 6;

type ClickHandler = (event: MouseEvent) => void;

/** Button.Action ve Button.Split'in açılır menüsü: konum, klavye, dışarı tıklama ve odak. */
const useMenu = (_anchor: Ref<HTMLElement | null>, getTrigger: () => HTMLButtonElement | null | undefined) => {
  // refs
  const _list = ref<HTMLDivElement | null>(null);

  // states
  const open = ref(false);

  // hooks
  const menuId = useId();

  // methods
  const getItems = () =>
    Array.from(_list.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);

  const close = () => {
    open.value = false;
  };

  const toggle = () => {
    open.value = !open.value;
  };

  const handleMenuKeyDown = (event: KeyboardEvent) => {
    const items = getItems();
    const next = nextMenuIndex(items.indexOf(document.activeElement as HTMLButtonElement), items.length, event.key);
    if (next === null) return;

    event.preventDefault();
    items[next]?.focus();
  };

  const updatePosition = (list: HTMLElement) => {
    if (!_anchor.value) return;

    const position = menuPosition(
      _anchor.value.getBoundingClientRect(),
      list.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      MENU_GAP,
    );

    list.style.top = `${position.top}px`;
    list.style.left = `${position.left}px`;
    list.style.visibility = "visible";
    list.style.opacity = "1";
  };

  /** Düğmeyi menü öğesine çevirir; tıklanınca önce menü kapanır, sonra düğmenin kendi olayı çalışır. */
  const renderItem = (child: VNode, defaults: Record<string, unknown>): VNode => {
    const own = child.props?.onClick as ClickHandler | ClickHandler[] | undefined;
    const item = cloneVNode(SLOTS.WithDefaults(child, defaults), { role: "menuitem", variant: "borderless" });

    item.props!.onClick = (event: MouseEvent) => {
      close();
      getTrigger()?.focus();
      [own ?? []].flat().forEach((handler) => handler(event));
    };
    return item;
  };

  // effects
  // Menü açıldığında konumla, ilk öğeye odaklan; dışarı tıklama, Escape ve yeniden boyutlandırmada kapat.
  watch(
    _list,
    (list, _previous, onCleanup) => {
      if (!list) return;

      updatePosition(list);
      getItems()[0]?.focus();

      const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Node;
        if (_anchor.value?.contains(target) || list.contains(target)) return;
        close();
      };

      const handleKeys = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        close();
        getTrigger()?.focus();
      };

      window.addEventListener("resize", close);
      document.addEventListener("click", handleClickOutside);
      document.addEventListener("keydown", handleKeys);

      onCleanup(() => {
        window.removeEventListener("resize", close);
        document.removeEventListener("click", handleClickOutside);
        document.removeEventListener("keydown", handleKeys);
      });
    },
    { flush: "post" },
  );

  return { _list, open, menuId, close, toggle, handleMenuKeyDown, renderItem };
};

export default useMenu;
