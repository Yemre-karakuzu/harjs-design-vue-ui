import { defineComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { IWizardSlots } from "./IProps";
import "../../../assets/css/components/navigation/wizard/styles.css";
import Typography from "../../data-display/typography";
import Button from "../../form/button";
import { Icon } from "../../icons";
import Flex from "../../layout/grid-system/flex/Flex";
import { getStepStatus } from "../steps/helpers";
import type { StepStatus } from "../steps/helpers";
import useStepFlow from "../steps/useStepFlow";
import { resolveWizardLocale } from "./helpers";
import type { StepProps } from "../../../libs/infrastructure/types";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IWizardLocale from "../../../libs/core/application/locales/wizard/IWizardLocale";
import WizardTR from "../../../libs/core/application/locales/wizard/tr";
import WizardEN from "../../../libs/core/application/locales/wizard/en";

const { Title, Paragraph } = Typography;

const STATUS_LOCALE: Record<StepStatus, keyof IWizardLocale> = {
  pending: "Wizard.Status.Pending",
  "in-progress": "Wizard.Status.InProgress",
  completed: "Wizard.Status.Completed",
};

const renderStatusIcon = (status: StepStatus, icon: StepProps["icon"]) => {
  if (status === "completed") return <Icon icon="CheckCircle-Fill" size={16} fill="var(--color-icon-success)" />;

  if (status === "in-progress") {
    return icon ? (
      <Icon icon={icon} size={16} fill="var(--color-icon-brand)" />
    ) : (
      <Icon class="is-spinning" icon="Spinner" size={16} fill="var(--color-icon-brand)" />
    );
  }

  return <Icon icon={icon ?? "Circle"} size={16} fill="var(--color-icon-tertiary)" />;
};

const WizardBase = defineComponent(
  (props: IProps, { emit, slots }) => {
    // refs
    const _stepList = ref<HTMLOListElement | null>(null);
    const _indicator = ref<HTMLLIElement | null>(null);
    const _stepItems: (HTMLElement | null)[] = [];

    // states
    const instant = ref(true);

    // hooks
    const { t } = useTranslation<IWizardLocale>(() => resolveWizardLocale(props.config?.locale), {
      tr: WizardTR,
      en: WizardEN,
    });
    const { activeStep, stepCount, errors, getAction, requestStep, complete } = useStepFlow(props, {
      onChange: (step) => emit("update:modelValue", step),
    });

    // methods
    // Caner: aktif adım zemini yeni adıma kayar (260ms emphasized).
    const placeIndicator = () => {
      const indicator = _indicator.value;
      const target = _stepItems[activeStep.value];
      if (!indicator || !target) return;

      indicator.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
      indicator.style.width = `${target.offsetWidth}px`;
      indicator.style.height = `${target.offsetHeight}px`;
    };

    // effects
    // İlk yerleşim geçişsiz yapılır; liste boyutu değişince gösterge yeniden ölçülür
    onMounted(() => {
      placeIndicator();

      const frame = window.requestAnimationFrame(() => {
        instant.value = false;
      });
      onBeforeUnmount(() => window.cancelAnimationFrame(frame));
    });

    watch(
      _stepList,
      (list, _previous, onCleanup) => {
        if (!list) return;

        const observer = new ResizeObserver(placeIndicator);
        observer.observe(list);
        onCleanup(() => observer.disconnect());
      },
      { flush: "post" },
    );

    watch([activeStep, stepCount], placeIndicator, { flush: "post" });

    return () => {
      // variables
      const { steps, title, description, data, validation } = props;
      const count = stepCount.value;
      const index = activeStep.value;
      const current = steps[index] as StepProps | undefined;
      const flowTitle = title ?? t("Wizard.Title");
      const percent = count > 0 ? ((index + 1) / count) * 100 : 0;

      // methods
      const renderSteps = () => (
        <ol ref={_stepList} class="steps" aria-label={t("Wizard.Steps")}>
          <li
            ref={_indicator}
            class={["active-indicator", { "is-instant": instant.value }]}
            role="presentation"
            aria-hidden="true"
          />
          {steps.map((step, order) => {
            const status = getStepStatus(index, order);
            const isCurrent = order === index;

            return (
              <li
                key={step.key || step.title || order}
                ref={(element) => {
                  _stepItems[order] = element as HTMLElement | null;
                }}
                class={["step-item", status, { "is-current": isCurrent }]}
              >
                <button
                  type="button"
                  class="step-trigger"
                  disabled={getAction(order) === "blocked"}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`${step.title}, ${t(STATUS_LOCALE[status])}`}
                  onClick={() => requestStep(order)}
                >
                  <span class={["status-icon", status]} aria-hidden="true">
                    {renderStatusIcon(status, step.icon)}
                  </span>
                  <span class="step-title">{step.title}</span>
                  {isCurrent ? (
                    <span class="caret" aria-hidden="true">
                      <Icon icon="CaretRight" size={16} fill="var(--color-icon-tertiary)" />
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      );

      const renderContent = (step: StepProps) =>
        step.content === undefined
          ? slots.content?.({ step, index, errors: errors.value })
          : SLOTS.InjectProps(step.content, {
              ...(data ? { data, "onUpdate:data": (next: object) => emit("update:data", next as never) } : {}),
              ...(validation ? { errors: errors.value } : {}),
            });

      const renderButtons = () => (
        <Flex flexDirection="row" gap="var(--space-12)">
          {() => [
            index > 0 ? (
              <Button type="button" variant="outlined" color="gray" onClick={() => requestStep(index - 1)}>
                {() => t("Wizard.Button.Back")}
              </Button>
            ) : null,
            index < count - 1 ? (
              <Button type="button" color="primary" onClick={() => requestStep(index + 1)}>
                {() => t("Wizard.Button.NextStep")}
              </Button>
            ) : (
              <Button type="button" color="primary" onClick={() => complete(() => emit("completed"))}>
                {() => t("Wizard.Button.Complete")}
              </Button>
            ),
          ]}
        </Flex>
      );

      return (
        <div class="har-wizard">
          <div class="sr-only" aria-live="polite">
            {current ? `${index + 1}/${count}${current.title ? `, ${current.title}` : ""}` : t("Wizard.Empty")}
          </div>
          <aside class="side-bar">
            <Flex flexDirection="column" gap="var(--space-16)">
              {() => [
                <Title size="lg" fontWeight="600">
                  {() => flowTitle}
                </Title>,
                description ? <Paragraph size="sm">{() => description}</Paragraph> : null,
                <div class="divider" />,
                count === 0 ? <Paragraph size="sm">{() => t("Wizard.Empty")}</Paragraph> : renderSteps(),
              ]}
            </Flex>
          </aside>

          <div class="panel">
            <div class="header">
              <Title size="lg">{() => current?.title ?? flowTitle}</Title>

              <div class="header-right">
                <div
                  class="progress"
                  role="progressbar"
                  aria-label={t("Wizard.Progress")}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(percent)}
                >
                  <div class="track">
                    <div class="fill" style={{ width: `${percent}%` }} />
                  </div>
                  <span>{`${current ? index + 1 : 0}/${count} ${t("Wizard.Title.Complete")}`}</span>
                </div>
              </div>
            </div>

            <div class="content">
              {current ? (
                <div key={current.key || index} class="panel-body">
                  {renderContent(current)}
                </div>
              ) : (
                <Paragraph size="sm">{() => t("Wizard.Empty")}</Paragraph>
              )}
            </div>

            {current ? <div class="footer">{renderButtons()}</div> : null}
          </div>
        </div>
      );
    };
  },
  {
    name: "Wizard",
    props: {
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
      "update:data": (_data: never) => true,
      "update:modelValue": (_currentStep: number) => true,
      completed: () => true,
    },
    slots: Object as SlotsType<IWizardSlots>,
  },
);

export default WizardBase;
