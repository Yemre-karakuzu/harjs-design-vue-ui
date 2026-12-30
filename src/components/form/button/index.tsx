import ButtonBase from "./Button";
import ButtonAction from "./action";
import ButtonGroup from "./group";
import ButtonSplit from "./split";

const Button = Object.assign(ButtonBase, { Group: ButtonGroup, Action: ButtonAction, Split: ButtonSplit });

export default Button;
