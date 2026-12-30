import type { HTMLAttributes } from "vue";
import type { ParagraphColors } from "../../../../libs/infrastructure/types";
import type { IFontWeightProps, ISizeProps } from "../../../../libs/infrastructure/types/IGlobalProps";

interface IProps extends ISizeProps, IFontWeightProps, Omit<HTMLAttributes, "color"> {
  color?: ParagraphColors | (string & {});
  align?: "left" | "center" | "right";
  cite?: string;
}

export default IProps;
