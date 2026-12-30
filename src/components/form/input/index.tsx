import InputBase from "./Input";
import { AddonAfter, AddonBefore, InputIcon } from "./parts";
import Decimal from "./decimal/Decimal";
import FormattedDecimal from "./formatted-decimal/FormattedDecimal";
import Phone from "./phone/Phone";
import Pin from "./pin/Pin";
import Tags from "./tags/Tags";
import Textarea from "./textarea/Textarea";

const Input = Object.assign(InputBase, {
  AddonBefore,
  AddonAfter,
  Icon: InputIcon,
  Decimal,
  FormattedDecimal,
  Phone,
  Pin,
  Textarea,
  Tags,
});

export default Input;
