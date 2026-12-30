import { defineComponent, useId } from "vue";
import type { SlotsType } from "vue";
import { PAPER_ELEVATIONS } from "./IProps";
import type IProps from "./IProps";
import type { IPaperSlots, PaperElevation } from "./IProps";
import "../../../assets/css/components/data-display/paper/styles.css";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";

const isElevation = (value: unknown): value is PaperElevation =>
  (PAPER_ELEVATIONS as readonly unknown[]).includes(value);

const Paper = defineComponent(
  (props: IProps, { slots }) => {
    // hooks
    const headingId = useId();

    return () => {
      // variables
      const children = slots.default?.();
      const action = SLOTS.Resolve(slots.action, props.action);
      // Desteklenmeyen elevation gelirse 1'e düş.
      const level = isElevation(props.elevation) ? props.elevation : 1;

      return (
        <section class={["har-paper", `elevation-${level}`]} aria-labelledby={props.title ? headingId : undefined}>
          {props.title || action ? (
            <header class="header">
              {props.title ? <h3 id={headingId}>{props.title}</h3> : null}
              {action ? <div class="actions">{action}</div> : null}
            </header>
          ) : null}

          {SLOTS.IsEmpty(children) ? null : <div class="content">{children}</div>}
        </section>
      );
    };
  },
  {
    name: "Paper",
    props: {
      title: null,
      action: null,
      elevation: { default: 1 },
    },
    slots: Object as SlotsType<IPaperSlots>,
  },
);

export default Paper;
