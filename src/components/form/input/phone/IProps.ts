import type { Option } from "../../../../libs/infrastructure/types";
import type IInputProps from "../IProps";

interface IProps extends IInputProps {
  /** Ülke kodları; `value` alanı "+90" biçimindedir. */
  options?: Option[];
  /** Controlled (`v-model:option`) seçili ülke kodu; numaranın maskesini belirler. */
  option?: string;
  "onUpdate:option"?: (option: string | undefined) => void;
}

export default IProps;
