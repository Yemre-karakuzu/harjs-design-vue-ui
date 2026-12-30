import type { CSSProperties, HTMLAttributes } from "vue";

export type GridSpan = number | "full";

interface IProps extends HTMLAttributes {
  columns?: number | CSSProperties["gridTemplateColumns"];
  rows?: number | CSSProperties["gridTemplateRows"];
  autoFlow?: CSSProperties["gridAutoFlow"];
  justifyItems?: CSSProperties["justifyItems"];
  alignItems?: CSSProperties["alignItems"];
  justifyContent?: CSSProperties["justifyContent"];
  alignContent?: CSSProperties["alignContent"];
  gap?: CSSProperties["gap"];
  rowGap?: CSSProperties["rowGap"];
  columnGap?: CSSProperties["columnGap"];
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  inline?: boolean;
}

export interface IItemProps extends HTMLAttributes {
  colSpan?: GridSpan | CSSProperties["gridColumn"];
  rowSpan?: GridSpan | CSSProperties["gridRow"];
}

export default IProps;
