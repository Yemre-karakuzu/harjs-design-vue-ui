import WizardBase from "./WizardBase";
import WizardDrawer from "./WizardDrawer";

const Wizard = Object.assign(WizardBase, { Drawer: WizardDrawer });

export default Wizard;
