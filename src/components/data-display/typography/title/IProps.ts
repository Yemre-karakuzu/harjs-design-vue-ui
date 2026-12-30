import type { HTMLAttributes } from "vue";
import type { ParagraphColors } from "../../../../libs/infrastructure/types";
import type { IFontWeightProps, ISizeProps, IUpperCaseProps } from "../../../../libs/infrastructure/types/IGlobalProps";

interface IProps extends ISizeProps, IUpperCaseProps, IFontWeightProps, Omit<HTMLAttributes, "color"> {
  align?: "left" | "center" | "right";
  color?: ParagraphColors | (string & {});
}

export default IProps;
