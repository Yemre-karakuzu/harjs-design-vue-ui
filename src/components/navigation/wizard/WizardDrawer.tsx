import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type { IWizardDrawerProps, IWizardSlots } from "./IProps";
import WizardBase from "./WizardBase";
import Drawer from "../../feedback/drawer";

const WizardDrawer = defineComponent(
  (props: IWizardDrawerProps, { emit, slots }) => {
    return () => {
      // variables
      const { open, placement, size, config, ...wizardProps } = props;

      return (
        <Drawer
          open={open}
          placement={placement}
          size={size}
          config={{ freeContent: config?.freeContent }}
          aria-label={wizardProps.title}
          onUpdate:open={(next: boolean) => emit("update:open", next)}
        >
          {() => (
            <WizardBase
              {...wizardProps}
              config={{ locale: config?.locale }}
              onUpdate:data={(data: never) => emit("update:data", data)}
              onUpdate:modelValue={(step: number) => emit("update:modelValue", step)}
              onCompleted={() => emit("completed")}
            >
              {slots}
            </WizardBase>
          )}
        </Drawer>
      );
    };
  },
  {
    name: "Wizard.Drawer",
    props: {
      open: { type: Boolean, required: true },
      placement: null,
      size: null,
      data: null,
      name: { required: true },
      title: null,
      description: null,
      steps: { type: Array, default: () => [] },
      modelValue: null,
      validation: null,
      config: null,
    },
    emits: {
      "update:open": (_open: boolean) => true,
      "update:data": (_data: never) => true,
      "update:modelValue": (_currentStep: number) => true,
      completed: () => true,
    },
    slots: Object as SlotsType<IWizardSlots>,
  },
);

export default WizardDrawer;
