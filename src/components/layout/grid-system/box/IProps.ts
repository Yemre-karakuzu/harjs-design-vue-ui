import type { CSSProperties, HTMLAttributes } from "vue";

interface IProps extends HTMLAttributes {
  direction?: "flex-start" | "center" | "flex-end";
  gap?: CSSProperties["gap"];
}

export default IProps;
