import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import Button from "../../../form/button";
import { Icon } from "../../../icons";
import Divider from "../../divider";
import type { IChildrenSlots } from "../../../../libs/infrastructure/types/IGlobalProps";

interface IProps {
  name: string;
  open: boolean;
  /** Etkin seçim sayısı; sıfırsa rozet çizilmez ve temizleme düğmesi kapanır. */
  count: number;
  clearText: string;
  onOpen: (name: string) => void;
  onClear: () => void;
}

/** Tarih ve seçim filtrelerinin ortak kabuğu: tetikleyici, panel ve temizleme düğmesi. */
const FilterPanel = defineComponent(
  (props: IProps, { slots }) =>
    () => (
      <div class="filter">
        <button
          type="button"
          class={["trigger", props.open ? "is-open" : undefined, props.count > 0 ? "is-active" : undefined]}
          aria-expanded={props.open}
          aria-haspopup="dialog"
          onClick={() => props.onOpen(props.name)}
        >
          <span class="label">{props.name}</span>
          {props.count > 0 ? <span class="badge">{props.count}</span> : null}
          <span class="chevron" aria-hidden="true">
            <Icon icon="ChevronDown" fill="currentColor" stroke="currentColor" />
          </span>
        </button>

        {props.open ? (
          <div
            class="panel"
            role="dialog"
            aria-label={props.name}
            onPointerdown={(event: PointerEvent) => event.stopPropagation()}
          >
            {slots.default?.()}

            <Divider config={{ margin: "var(--space-8) 0" }} />

            <div class="panel-footer">
              <Button variant="borderless" color="red" size="sm" disabled={props.count === 0} onClick={props.onClear}>
                {() => props.clearText}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    ),
  {
    name: "KanbanBoard.FilterPanel",
    props: {
      name: { type: String, required: true },
      open: { type: Boolean, required: true },
      count: { type: Number, required: true },
      clearText: { type: String, required: true },
      onOpen: { type: Function as unknown as () => IProps["onOpen"], required: true },
      onClear: { type: Function as unknown as () => IProps["onClear"], required: true },
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default FilterPanel;
