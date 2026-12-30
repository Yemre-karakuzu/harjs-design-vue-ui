import { defineComponent } from "vue";
import type { SVGAttributes } from "vue";
import type { Icons } from "../../libs/infrastructure/types";
import { ICON_PATHS } from "./paths";

export type IconProps = {
  icon: Icons;
  size?: string | number;
  fill?: string;
} & Omit<SVGAttributes, "fill">;

const Icon = defineComponent(
  (props: IconProps) => () => {
    // variables
    const d = ICON_PATHS[props.icon];

    if (!d) return null;

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        width={props.size}
        height={props.size}
        fill={props.fill}
        aria-hidden="true"
      >
        <path d={d} />
      </svg>
    );
  },
  {
    name: "Icon",
    props: {
      icon: { required: true },
      size: { default: 16 },
      fill: { default: "currentColor" },
    },
  },
);

export { Icon };
export default Icon;
