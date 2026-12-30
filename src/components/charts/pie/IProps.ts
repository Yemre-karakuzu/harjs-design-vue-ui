import type { HTMLAttributes } from "vue";
import type { PieChartDataType } from "../../../libs/infrastructure/types";

interface IProps extends Omit<HTMLAttributes, "title"> {
  title: string;
  data: PieChartDataType[];
  size?: number;
}

export default IProps;
