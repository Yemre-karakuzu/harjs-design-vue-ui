import RadioBase from "./Radio";
import RadioCard from "./card";
import RadioGroup from "./group";

const Radio = Object.assign(RadioBase, { Card: RadioCard, Group: RadioGroup });

export default Radio;
