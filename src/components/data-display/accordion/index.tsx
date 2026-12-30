import { computed, defineComponent, shallowRef, useId } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/accordion/styles.css";
import { Icon } from "../../icons";
import { toggleKey } from "./helpers";

const Accordion = defineComponent(
  (props: IProps, { emit }) => {
    // states
    const uncontrolled = shallowRef<string[]>(props.defaultValue ?? []);

    // hooks
    const uid = useId();

    // variables
    const open = computed(() => props.modelValue ?? uncontrolled.value);
    const indicator = computed(() => props.config?.indicator ?? "chevron");

    // methods
    const handleToggle = (key: string) => {
      const next = toggleKey(open.value, key, props.multiple ?? true);
      if (props.modelValue === undefined) uncontrolled.value = next;
      emit("update:modelValue", next);
    };

    const renderIndicator = () => {
      if (indicator.value === "plus") return <Icon icon="Add" size={16} />;
      if (indicator.value === "chevron-close") return <Icon icon="X" size={16} />;
      if (indicator.value === "plus-minus") {
        return (
          <span class="plus-minus">
            <span class="bar horizontal" />
            <span class="bar vertical" />
          </span>
        );
      }
      return <Icon icon="CaretRight" size={16} />;
    };

    return () => (
      <div class={["har-accordion", `indicator-${indicator.value}`]}>
        {props.items.map((item) => {
          const expanded = open.value.includes(item.key);
          const headerId = `${uid}-${item.key}-header`;
          const panelId = `${uid}-${item.key}-panel`;

          return (
            <div key={item.key} class={["item", expanded ? "is-open" : undefined]}>
              <button
                type="button"
                id={headerId}
                class="header"
                aria-expanded={expanded}
                aria-controls={panelId}
                disabled={item.disabled}
                onClick={() => handleToggle(item.key)}
              >
                <span class="title">{item.title}</span>
                <span class="indicator" aria-hidden="true">
                  {renderIndicator()}
                </span>
              </button>
              <div id={panelId} class="panel" role="region" aria-labelledby={headerId}>
                <div class="panel-body">
                  <div class="panel-inner">{item.content}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  },
  {
    name: "Accordion",
    props: {
      items: { required: true },
      multiple: { type: Boolean, default: true },
      modelValue: null,
      defaultValue: null,
      config: null,
    },
    emits: { "update:modelValue": (_value: string[]) => true },
  },
);

export default Accordion;
