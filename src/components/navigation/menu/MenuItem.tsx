import { defineComponent } from "vue";
import type { IMenuItemProps } from "./IProps";
import { menuKey } from "./helpers";

const getVisibleButtons = (nav: HTMLElement) =>
  [...nav.querySelectorAll<HTMLButtonElement>("button.item-render")].filter((button) => button.tabIndex !== -1);

const MenuItem = defineComponent(
  (props: IMenuItemProps) => {
    // methods
    const handleKeyDown = (event: KeyboardEvent) => {
      const button = event.currentTarget as HTMLButtonElement;
      const nav = button.closest<HTMLElement>("nav.har-menu");
      if (!nav) return;

      if (event.key === "Escape") {
        // Escape ile açık grubu kapat ve tetikleyiciye odaklan...
        const group = button
          .closest("ul.submenu.opened")
          ?.parentElement?.querySelector<HTMLButtonElement>(":scope > .item-render");
        if (!group) return;
        event.preventDefault();
        group.click();
        group.focus();
        return;
      }

      const isOpen = props.openMenus.includes(menuKey(props.item.key));
      if (event.key === (isOpen ? "ArrowLeft" : "ArrowRight") && props.item.type === "group" && props.isMenuLocked) {
        event.preventDefault();
        props.activate(props.item);
        return;
      }

      const buttons = getVisibleButtons(nav);
      const index = buttons.indexOf(button);
      const targets: Record<string, number> = {
        ArrowDown: (index + 1) % buttons.length,
        ArrowUp: (index - 1 + buttons.length) % buttons.length,
        Home: 0,
        End: buttons.length - 1,
      };
      if (index < 0 || !(event.key in targets)) return;

      event.preventDefault();
      buttons[targets[event.key]]?.focus();
    };

    return () => {
      // variables
      const { item, openMenus, selectedKey, isMenuLocked, focusable, idPrefix, activate } = props;
      const key = menuKey(item.key);
      const isGroup = item.type === "group";
      const isDivider = item.type === "divider";
      const isOpen = openMenus.includes(key);
      const isSelected = selectedKey === key && !isGroup && !isDivider;
      const hasSubmenu = Boolean(item.submenu?.length);
      const submenuId = `${idPrefix}-${key}-submenu`;
      const controlsSubmenu = isGroup && hasSubmenu && isMenuLocked;
      const icon = <span class="icon">{item.icon ?? <span class="no-icon" />}</span>;

      // refs
      const _renderClassName = [
        "item-render",
        isMenuLocked ? "align-left" : "align-center",
        { "with-submenu": hasSubmenu, opened: isOpen },
      ];

      return (
        <li
          data-menu-id={`har-menu-${key}`}
          class={{ divider: isDivider, selected: isSelected, "has-submenu": hasSubmenu }}
        >
          {isDivider ? (
            <div class={_renderClassName}>{isMenuLocked ? <hr /> : icon}</div>
          ) : (
            <button
              type="button"
              class={_renderClassName}
              tabindex={focusable ? 0 : -1}
              aria-current={isSelected ? "page" : undefined}
              aria-expanded={controlsSubmenu ? isOpen : undefined}
              aria-controls={controlsSubmenu ? submenuId : undefined}
              aria-label={!isMenuLocked && typeof item.render === "string" ? item.render : undefined}
              onClick={() => activate(item)}
              onKeydown={handleKeyDown}
            >
              {icon}
              {isMenuLocked ? <span class="item">{item.render}</span> : null}
              {isMenuLocked && hasSubmenu ? <span class={["submenu-arrow", { opened: isOpen }]} /> : null}
            </button>
          )}

          {item.submenu && isMenuLocked ? (
            <ul id={submenuId} class={["submenu", { opened: isOpen }]} aria-hidden={!isOpen}>
              {item.submenu.map((child, index) => (
                <MenuItem
                  key={child.key ?? `${key}-${index}`}
                  {...props}
                  item={child}
                  focusable={focusable && isOpen}
                />
              ))}
            </ul>
          ) : null}
        </li>
      );
    };
  },
  {
    name: "Menu.Item",
    props: {
      item: { required: true },
      openMenus: { required: true },
      selectedKey: null,
      isMenuLocked: Boolean,
      focusable: Boolean,
      idPrefix: { required: true },
      activate: { required: true },
    },
  },
);

export default MenuItem;
