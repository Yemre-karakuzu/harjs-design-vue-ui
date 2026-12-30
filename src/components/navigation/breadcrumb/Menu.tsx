import { Teleport, defineComponent, ref, useId, watch } from "vue";
import type { SlotsType, VNode } from "vue";
import CrumbControl from "./CrumbControl";
import { placeMenu } from "./helpers";
import type { BreadcrumbEntry } from "./helpers";
import Button from "../../form/button";
import { nextMenuIndex } from "../../form/button/action/helpers";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

interface IMenuProps {
  label: string;
  items: BreadcrumbEntry[];
  /** Verilirse tetikleyici kare ikon düğmesi olur; yoksa slot içeriği gösterilir. */
  icon?: VNode;
}

const Menu = defineComponent(
  (props: IMenuProps, { slots }) => {
    // refs
    const _trigger = ref<HTMLSpanElement | null>(null);
    const _menu = ref<HTMLDivElement | null>(null);

    // states
    const open = ref(false);

    // hooks
    const id = useId();

    // variables
    const menuId = `har-breadcrumb-menu${id}`;

    // methods
    const getItems = () =>
      Array.from(_menu.value?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);

    const close = () => {
      open.value = false;
    };

    const updatePosition = () => {
      const trigger = _trigger.value;
      const menu = _menu.value;
      if (!trigger || !menu) return;

      const next = placeMenu(trigger.getBoundingClientRect(), menu.getBoundingClientRect(), {
        width: window.innerWidth,
        height: window.innerHeight,
      });
      menu.style.top = `${next.top}px`;
      menu.style.left = `${next.left}px`;
    };

    const handlePointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (_trigger.value?.contains(target) || _menu.value?.contains(target)) return;
      close();
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close();
      _trigger.value?.querySelector("button")?.focus();
    };

    const handleMenuKeyDown = (event: KeyboardEvent) => {
      const items = getItems();
      const next = nextMenuIndex(items.indexOf(document.activeElement as HTMLElement), items.length, event.key);
      if (next === null) return;

      event.preventDefault();
      items[next]?.focus();
    };

    // effects
    // Menü açılınca konumla ve ilk tıklanabilir öğeye odaklan
    watch(
      open,
      (isOpen, _previous, onCleanup) => {
        if (!isOpen) return;

        updatePosition();
        getItems()[0]?.focus();
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, { capture: true, passive: true });
        document.addEventListener("mousedown", handlePointer);
        document.addEventListener("keydown", handleEscape, true);

        onCleanup(() => {
          window.removeEventListener("resize", updatePosition);
          window.removeEventListener("scroll", updatePosition, true);
          document.removeEventListener("mousedown", handlePointer);
          document.removeEventListener("keydown", handleEscape, true);
        });
      },
      { flush: "post" },
    );

    return () => (
      <>
        <span ref={_trigger} class="menu-trigger">
          <Button
            variant="borderless"
            color="gray"
            size="xs"
            shape={props.icon ? "square" : undefined}
            icon={props.icon ? { element: props.icon } : undefined}
            aria-label={props.label}
            aria-haspopup="menu"
            aria-expanded={open.value}
            aria-controls={open.value ? menuId : undefined}
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {props.icon ? undefined : () => slots.default?.()}
          </Button>
        </span>
        {/* Tıklamayla açıldığı için sunucuda hiç render edilmez */}
        {open.value ? (
          <Teleport to="body">
            <div ref={_menu} id={menuId} class="har-breadcrumb-menu" role="menu" onKeydown={handleMenuKeyDown}>
              {props.items.map(({ item, key }) => (
                <CrumbControl key={key} item={item} role="menuitem" onActivate={close} />
              ))}
            </div>
          </Teleport>
        ) : null}
      </>
    );
  },
  {
    name: "Breadcrumb.Menu",
    props: { label: { required: true }, items: { required: true }, icon: null },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Menu;
