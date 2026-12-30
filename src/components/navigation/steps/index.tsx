import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IStepsSlots } from "./IProps";
import "../../../assets/css/components/navigation/steps/styles.css";
import Button from "../../form/button";
import { Icon } from "../../icons";
import { getStepStatus, getStepsThemeStyle, resolveStepsOrientation } from "./helpers";
import type { StepStatus } from "./helpers";
import useStepFlow from "./useStepFlow";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IStepsLocale from "../../../libs/core/application/locales/steps/IStepsLocale";
import StepsTR from "../../../libs/core/application/locales/steps/tr";
import StepsEN from "../../../libs/core/application/locales/steps/en";

const STATUS_LOCALE: Record<StepStatus, keyof IStepsLocale> = {
  pending: "Steps.Status.Pending",
  "in-progress": "Steps.Status.InProgress",
  completed: "Steps.Status.Completed",
};

const Steps = defineComponent(
  (props: IProps, { emit, slots }) => {
    // hooks
    const { t } = useTranslation<IStepsLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: StepsTR,
      en: StepsEN,
    });
    const { activeStep, stepCount, errors, getAction, requestStep } = useStepFlow(props, {
      isAutomatic: () => Boolean(props.config?.isAutomatic),
      onChange: (step) => emit("update:modelValue", step),
    });

    return () => {
      if (stepCount.value === 0) return null;

      // variables
      const { steps, config, labels, validation } = props;
      const index = activeStep.value;
      const current = steps[index];
      const isLast = index === stepCount.value - 1;
      const stepLabel = labels?.step ?? t("Steps.Step");
      const progress = { width: `${((index + 1) / stepCount.value) * 100}%` };
      const layout = config?.header ? "is-header" : `is-${resolveStepsOrientation(props.variant, props.direction)}`;

      // methods
      const renderHeader = () => (
        <>
          <div class="header">
            {current.icon ? (
              <span class="icon-circle" aria-hidden="true">
                <Icon icon={current.icon} size={22} fill="currentColor" />
              </span>
            ) : null}
            <span class="header-copy">
              <span class="step">{`${stepLabel} ${index + 1}`}</span>
              <span class="title">{current.title}</span>
            </span>
          </div>
          <div class="progress" aria-hidden="true">
            <span class="track">
              <span class="fill" style={progress} />
            </span>
          </div>
        </>
      );

      const renderSteps = () => (
        <>
          <nav aria-label={t("Steps.Label")}>
            <ol class="steps">
              {steps.map((step, order) => {
                const status = getStepStatus(index, order);
                const isCurrent = order === index;

                return (
                  <li key={step.key || step.title || order} class={["item", status, { "is-current": isCurrent }]}>
                    <button
                      type="button"
                      class="step-trigger"
                      disabled={getAction(order) === "blocked"}
                      aria-current={isCurrent ? "step" : undefined}
                      aria-label={`${stepLabel} ${order + 1}: ${step.title}, ${t(STATUS_LOCALE[status])}`}
                      onClick={() => requestStep(order)}
                    >
                      <span class={["item-icon", status]} aria-hidden="true">
                        {status === "completed" ? (
                          <Icon class="check" icon="Check" size={16} fill="currentColor" />
                        ) : step.icon ? (
                          <Icon class="glyph" icon={step.icon} size={16} fill="currentColor" />
                        ) : (
                          <span class="dot" />
                        )}
                      </span>
                      <span class="item-informations">
                        <span class="title">{step.title}</span>
                        {step.description ? <span class="description">{step.description}</span> : null}
                      </span>
                    </button>
                    {order < stepCount.value - 1 ? <span class={["connector", status]} aria-hidden="true" /> : null}
                  </li>
                );
              })}
            </ol>
          </nav>

          <div class="mobile-progress" aria-hidden="true">
            <span class="track">
              <span class="fill" style={progress} />
            </span>
          </div>
        </>
      );

      const renderContent = () => {
        if (current.content === undefined) {
          return slots.content?.({ step: current, index, errors: errors.value });
        }
        return validation ? SLOTS.InjectProps(current.content, { errors: errors.value }) : current.content;
      };

      return (
        <div class={["har-steps", layout]} style={getStepsThemeStyle(config?.theme)}>
          <div class="sr-only" aria-live="polite">
            {`${stepLabel} ${index + 1} ${t("Steps.Of")} ${stepCount.value}${current.title ? `, ${current.title}` : ""}`}
          </div>

          {config?.header ? renderHeader() : renderSteps()}

          <div class="content">
            <div key={current.key || index} class="panel">
              {renderContent()}
            </div>

            {config?.isAutomatic ? null : (
              <div class="buttons">
                {index > 0 ? (
                  <Button type="button" variant="outlined" color="gray" onClick={() => requestStep(index - 1)}>
                    {() => labels?.back ?? t("Steps.Button.Back")}
                  </Button>
                ) : null}

                {slots.default?.()}

                {isLast ? null : (
                  <Button type="button" color="primary" onClick={() => requestStep(index + 1)}>
                    {() => labels?.next ?? t("Steps.Button.Next")}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      );
    };
  },
  {
    name: "Steps",
    props: {
      name: { required: true },
      steps: { type: Array, default: () => [] },
      modelValue: null,
      validation: null,
      variant: null,
      direction: null,
      config: null,
      labels: null,
    },
    emits: {
      "update:modelValue": (_currentStep: number) => true,
    },
    slots: Object as SlotsType<IStepsSlots>,
  },
);

export default Steps;
