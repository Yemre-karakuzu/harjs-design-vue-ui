import { defineComponent } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/skeleton/styles.css";
import STYLE from "../../../libs/infrastructure/shared/STYLE";

const Skeleton = defineComponent(
  (props: IProps) => () => (
    <span
      class={["har-skeleton", props.shape]}
      style={{
        width: STYLE.ToLength(props.width),
        // Circle kare oranını korur.
        height: STYLE.ToLength(props.height ?? (props.shape === "circle" ? props.width : undefined)),
      }}
      aria-hidden="true"
    />
  ),
  {
    name: "Skeleton",
    props: {
      shape: { default: "line" },
      width: null,
      height: null,
    },
  },
);

export default Skeleton;
