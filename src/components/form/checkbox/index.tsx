import CheckboxBase from "./Checkbox";
import CheckboxCard from "./card";
import CheckboxGroup from "./group";

const Checkbox = Object.assign(CheckboxBase, { Card: CheckboxCard, Group: CheckboxGroup });

export default Checkbox;
