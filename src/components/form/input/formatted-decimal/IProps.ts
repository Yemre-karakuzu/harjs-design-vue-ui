import type IDecimalProps from "../decimal/IProps";

interface IProps extends IDecimalProps {
  /** Ondalık basamak sayısı. Varsayılan: en az 0, en fazla 2. */
  digits?: { minimum?: number; maximum?: number };
}

export default IProps;
