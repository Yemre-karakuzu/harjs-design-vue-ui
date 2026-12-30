import { Teleport, defineComponent, ref, useId, watch } from "vue";
import Button from "../../form/button";
import { menuPosition, nextMenuIndex } from "../../form/button/action/helpers";
import { Icon } from "../../icons";
import type { Option } from "../../../libs/infrastructure/types";

// Liste ile düğme arasındaki boşluk (px): --space-4
const LIST_GAP = 4;

interface IProps {
  label: string;
  value: Option;
  options: Option[];
  disabled?: boolean;
  onChange: (option: Option) => void;
}

const PageSize = defineComponent(
  (props: IProps) => {
    // refs
    const _trigger = ref<HTMLDivElement | null>(null);
    const _list = ref<HTMLUListElement | null>(null);

    // states
    const open = ref(false);

    // hooks
    const listId = useId();

    // methods
    const getItems = () => Array.from(_list.value?.querySelectorAll<HTMLLIElement>('[role="option"]') ?? []);

    const handlePosition = () => {
      if (!_trigger.value || !_list.value) return;

      const position = menuPosition(
        _trigger.value.getBoundingClientRect(),
        _list.value.getBoundingClientRect(),
        { width: window.innerWidth, height: window.innerHeight },
        LIST_GAP,
      );
      _list.value.style.top = `${position.top}px`;
      _list.value.style.left = `${position.left}px`;
      _list.value.style.visibility = "visible";
    };

    const close = () => {
      open.value = false;
      _trigger.value?.querySelector("button")?.focus();
    };

    const handleSelect = (option: Option) => {
      close();
      if (option.value !== props.value.value) props.onChange(option);
    };

    const handleTriggerKeyDown = (event: KeyboardEvent) => {
      if (props.disabled || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
      event.preventDefault();
      open.value = true;
    };

    const handleListKeyDown = (event: KeyboardEvent) => {
      const items = getItems();
      const current = items.indexOf(document.activeElement as HTMLLIElement);

      if (event.key === "Escape" || event.key === "Tab") {
        event.preventDefault();
        // Tablo bir Modal ya da Drawer içindeyse Escape yalnız listeyi kapatır
        event.stopPropagation();
        close();
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (props.options[current]) handleSelect(props.options[current]);
        return;
      }

      const next = nextMenuIndex(current, items.length, event.key);
      if (next === null) return;
      event.preventDefault();
      items[next]?.focus();
    };

    // effects
    // Liste açılınca konumlanır ve seçili satıra odaklanır; kaydırma ve boyut değişiminde düğmeyi izler
    watch(
      _list,
      (list, _previous, onCleanup) => {
        if (!list) return;

        handlePosition();

        const items = getItems();
        (items.find((item) => item.ariaSelected === "true") ?? items[0])?.focus({ preventScroll: true });

        const handleClickOutside = (event: MouseEvent) => {
          const path = event.composedPath();
          if (path.includes(list) || (_trigger.value && path.includes(_trigger.value))) return;
          open.value = false;
        };

        document.addEventListener("click", handleClickOutside);
        window.addEventListener("scroll", handlePosition, true);
        window.addEventListener("resize", handlePosition);
        onCleanup(() => {
          document.removeEventListener("click", handleClickOutside);
          window.removeEventListener("scroll", handlePosition, true);
          window.removeEventListener("resize", handlePosition);
        });
      },
      { flush: "post" },
    );

    return () => {
      // variables
      const { label, value, options } = props;

      return (
        <div class="page-size">
          <span class="page-size-label">{label}</span>

          <div ref={_trigger} class="page-size-trigger" onKeydown={handleTriggerKeyDown}>
            <Button
              variant="borderless"
              color="gray"
              size="sm"
              disabled={props.disabled}
              icon={{ element: <Icon icon="ChevronDown" size={16} />, position: "end" }}
              aria-label={`${label}: ${value.text}`}
              aria-haspopup="listbox"
              aria-expanded={open.value}
              aria-controls={open.value ? listId : undefined}
              onClick={() => {
                open.value = !open.value;
              }}
            >
              {() => value.text}
            </Button>
          </div>

          {open.value ? (
            <Teleport to="body">
              <ul
                ref={_list}
                id={listId}
                class="har-pagination-sizes"
                role="listbox"
                aria-label={label}
                onKeydown={handleListKeyDown}
              >
                {options.map((option) => (
                  <li
                    key={String(option.value)}
                    role="option"
                    tabindex={-1}
                    aria-selected={option.value === value.value}
                    onClick={() => handleSelect(option)}
                  >
                    <span>{option.text}</span>
                    {option.value === value.value ? <Icon icon="Check" size={16} /> : null}
                  </li>
                ))}
              </ul>
            </Teleport>
          ) : null}
        </div>
      );
    };
  },
  {
    name: "Pagination.PageSize",
    props: { label: null, value: null, options: null, disabled: Boolean, onChange: null },
  },
);

export default PageSize;
