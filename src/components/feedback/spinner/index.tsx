import { defineComponent } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/spinner/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";

const Spinner = defineComponent(
  (props: IProps) => () => {
    // refs
    const _spinnerClassName: string[] = [
      "har-spinner",
      ...Utils.GetClassName(undefined, props.status, undefined, undefined, props.size),
    ];

    // variables
    const decorative = props.label === "";

    return (
      <span
        class={_spinnerClassName}
        role={decorative ? undefined : "status"}
        aria-live={decorative ? undefined : "polite"}
        aria-busy={decorative ? undefined : true}
        aria-hidden={decorative || undefined}
      >
        {!decorative ? <span class="label">{props.label}</span> : null}
        <span class="track" aria-hidden="true" />
      </span>
    );
  },
  {
    name: "Spinner",
    props: {
      size: { default: "md" },
      status: { default: "primary" },
      label: { default: "Loading" },
    },
  },
);

export default Spinner;
