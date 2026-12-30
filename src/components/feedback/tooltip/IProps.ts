import type { TooltipDirection } from "./position";

interface IProps {
  /**
   * Short copy shown in the tooltip.
   * A string renders as a single line. An array renders a bullet list.
   */
  text: string | string[];
  /**
   * Preferred side of the trigger. Flips when that side does not fit.
   * @default "top"
   */
  direction?: TooltipDirection;
  /** Controlled visibility. When set, hover, focus and Escape no longer open or close the tooltip. */
  open?: boolean;
}

export default IProps;
