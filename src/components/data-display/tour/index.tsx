import { Teleport, computed, defineComponent, onMounted, ref, useId, watch } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/tour/styles.css";
import Button from "../../form/button";
import Typography from "../typography";
import {
  clampTourStep,
  collectScrollParents,
  getTourNavState,
  getTourStorageKey,
  readTourSeen,
  resolveTourTarget,
  scrollTourTargetIntoView,
  shouldAutoOpenTour,
  writeTourSeen,
} from "./helpers";
import {
  TOUR_SPOTLIGHT_PADDING,
  TOUR_VIEWPORT_PADDING,
  calculateTourPosition,
  getSpotlightRect,
  getTourPanelFallbackPosition,
  intersectBoxes,
  rectToBox,
} from "./position";
import type { TourBox, TourPlacement } from "./position";
import OVERLAY from "../../../libs/infrastructure/shared/OVERLAY";
import usePresence from "../../../libs/core/application/hooks/usePresence";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITourLocale from "../../../libs/core/application/locales/tour/ITourLocale";
import TourTR from "../../../libs/core/application/locales/tour/tr";
import TourEN from "../../../libs/core/application/locales/tour/en";

const { Title, Paragraph } = Typography;

const EXIT_MS = 180;

const placeAt = (node: HTMLElement | null, box: Partial<Pick<TourBox, "top" | "left" | "width" | "height">>) => {
  if (!node) return;
  Object.entries(box).forEach(([key, value]) => node.style.setProperty(key, `${value}px`));
};

const Tour = defineComponent(
  (props: IProps, { emit }) => {
    // refs
    const _panel = ref<HTMLDivElement | null>(null);
    const _spotlight = ref<HTMLDivElement | null>(null);
    let _positionFrame = 0;

    // states
    const internalOpen = ref(false);
    const internalStep = ref(0);
    const placement = ref<TourPlacement>("bottom");
    const hasTarget = ref(false);

    // variables
    const stepCount = computed(() => props.steps.length);
    const isOpen = computed(() => stepCount.value > 0 && (props.open ?? internalOpen.value));
    const activeStep = computed(() => clampTourStep(props.modelValue ?? internalStep.value, stepCount.value));
    const current = computed(() => props.steps[activeStep.value]);

    // methods
    const focusPanel = () => (OVERLAY.GetFocusable(_panel.value)[0] ?? _panel.value)?.focus({ preventScroll: true });

    // hooks
    const uid = useId();
    const { t } = useTranslation<ITourLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: TourTR,
      en: TourEN,
    });
    const { mounted, active, entered, visible } = usePresence(isOpen, { exitMs: EXIT_MS, onEntered: focusPanel });

    // variables -> Ids
    const titleId = `${uid}-title`;
    const descriptionId = `${uid}-description`;

    // methods -> Steps
    const commitStep = (step: number) => {
      const next = clampTourStep(step, stepCount.value);
      if (next === activeStep.value) return;
      if (props.modelValue === undefined) internalStep.value = next;
      emit("update:modelValue", next);
    };

    const dismiss = (reason: "skip" | "finish") => {
      if (props.name) writeTourSeen(getTourStorageKey(props.name));
      if (props.open === undefined) internalOpen.value = false;
      emit("update:open", false);
      if (reason === "finish") emit("finish");
      else emit("skip");
    };

    const handleKeys = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        OVERLAY.TrapTab(event, _panel.value);
        return;
      }

      if (event.key !== "Escape" || props.disableCloseOnEsc) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss("skip");
    };

    // methods -> Layout
    const updateLayout = () => {
      const panel = _panel.value;
      if (!panel) return;

      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const { width, height } = panel.getBoundingClientRect();
      const target = resolveTourTarget(current.value?.target);
      hasTarget.value = target !== null;

      if (!target) {
        placeAt(panel, getTourPanelFallbackPosition({ width, height }, viewport));
        placeAt(_spotlight.value, { top: 0, left: 0, width: 0, height: 0 });
        return;
      }

      const padding = props.config?.padding ?? TOUR_SPOTLIGHT_PADDING;
      const targetBox = getSpotlightRect(rectToBox(target.getBoundingClientRect()), padding);
      let box = targetBox;

      // Hedefin kaydırılan bir alanın dışında kalan kısmı vurgulanmaz
      for (const parent of collectScrollParents(target)) {
        const clipped = intersectBoxes(box, rectToBox(parent.getBoundingClientRect()));
        if (!clipped) {
          box = targetBox;
          break;
        }
        box = clipped;
      }

      box =
        intersectBoxes(box, { top: 0, left: 0, ...viewport, right: viewport.width, bottom: viewport.height }) ?? box;

      const next = calculateTourPosition({
        triggerRect: box,
        panelRect: { width, height },
        placement: current.value?.placement ?? "bottom",
        viewport,
      });

      placeAt(_spotlight.value, { top: box.top, left: box.left, width: box.width, height: box.height });
      placeAt(panel, { top: next.top, left: next.left });
      placement.value = next.placement;
    };

    const scheduleLayout = () => {
      if (_positionFrame) return;
      _positionFrame = window.requestAnimationFrame(() => {
        _positionFrame = 0;
        updateLayout();
      });
    };

    // effects
    // Hedef DOM ve localStorage ancak tarayıcıda hazır olduğu için ilk açılış kararı burada verilir
    onMounted(() => {
      if (props.open !== undefined) return;
      internalOpen.value =
        !props.name ||
        shouldAutoOpenTour({
          once: props.config?.once ?? true,
          seen: readTourSeen(getTourStorageKey(props.name)),
        });
    });

    // Açıkken klavyeyi dinle; kapanınca odağı geri ver
    watch(active, (isActive, _previous, onCleanup) => {
      if (!isActive) return;

      const previousFocus = document.activeElement as HTMLElement | null;
      document.addEventListener("keydown", handleKeys);

      onCleanup(() => {
        document.removeEventListener("keydown", handleKeys);
        previousFocus?.focus({ preventScroll: true });
      });
    });

    // Adım değişince düğmeler de değişir; odak panelde kalsın
    watch(
      activeStep,
      () => {
        if (active.value && entered.value) focusPanel();
      },
      { flush: "post" },
    );

    // Adımın hedefini görünür alana getir; hedef, panel ya da sayfa değiştikçe yerleşimi güncelle
    watch(
      [active, activeStep, () => current.value?.target, () => current.value?.placement, () => props.config?.padding],
      ([isActive], _previous, onCleanup) => {
        if (!isActive) return;

        const target = resolveTourTarget(current.value?.target);
        if (target) scrollTourTargetIntoView(target, TOUR_VIEWPORT_PADDING);
        updateLayout();

        const observer = new ResizeObserver(scheduleLayout);
        if (_panel.value) observer.observe(_panel.value);
        if (target) observer.observe(target);
        window.addEventListener("resize", scheduleLayout);
        window.addEventListener("scroll", scheduleLayout, { capture: true, passive: true });

        onCleanup(() => {
          observer.disconnect();
          window.removeEventListener("resize", scheduleLayout);
          window.removeEventListener("scroll", scheduleLayout, true);
          window.cancelAnimationFrame(_positionFrame);
          _positionFrame = 0;
        });
      },
      { flush: "post" },
    );

    return () => {
      if (!mounted.value || !visible.value || stepCount.value === 0) return null;

      // variables
      const { labels } = props;
      const { title, description } = current.value;
      const nav = getTourNavState(activeStep.value, stepCount.value);
      const progress = `${activeStep.value + 1} ${t("Tour.Of")} ${stepCount.value}`;

      return (
        <Teleport to="body">
          <div class={["har-tour", { "is-entered": entered.value }]} aria-hidden={!isOpen.value}>
            <div class={["har-tour-blocker", { "is-fallback": !hasTarget.value }]} />

            <div
              ref={_spotlight}
              class={["har-tour-spotlight", { "is-hidden": !hasTarget.value }]}
              aria-hidden="true"
            />

            <div
              ref={_panel}
              class={[
                "har-tour-panel",
                hasTarget.value ? placement.value : "is-fallback",
                { "is-entered": entered.value },
              ]}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? titleId : undefined}
              aria-describedby={description ? descriptionId : undefined}
              tabindex={-1}
            >
              <div class="sr-only" aria-live="polite">
                {`${labels?.step ?? t("Tour.Step")} ${progress}${title ? `, ${title}` : ""}`}
              </div>

              <div class="header">
                <span class="progress">{progress}</span>
                {title ? (
                  <Title id={titleId} size="md">
                    {() => title}
                  </Title>
                ) : null}
              </div>

              {description ? (
                <Paragraph id={descriptionId} class="description" size="sm">
                  {() => description}
                </Paragraph>
              ) : null}

              <div class="footer">
                {nav.showSkip ? (
                  <Button variant="borderless" color="gray" size="sm" onClick={() => dismiss("skip")}>
                    {() => labels?.skip ?? t("Tour.Button.Skip")}
                  </Button>
                ) : null}

                <div class="actions">
                  {nav.showPrevious ? (
                    <Button variant="outlined" color="gray" size="sm" onClick={() => commitStep(activeStep.value - 1)}>
                      {() => labels?.previous ?? t("Tour.Button.Previous")}
                    </Button>
                  ) : null}

                  {nav.showNext ? (
                    <Button color="primary" size="sm" onClick={() => commitStep(activeStep.value + 1)}>
                      {() => labels?.next ?? t("Tour.Button.Next")}
                    </Button>
                  ) : null}

                  {nav.showFinish ? (
                    <Button color="primary" size="sm" onClick={() => dismiss("finish")}>
                      {() => labels?.finish ?? t("Tour.Button.Finish")}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </Teleport>
      );
    };
  },
  {
    name: "Tour",
    inheritAttrs: false,
    props: {
      steps: { type: Array, default: () => [] },
      open: { type: Boolean, default: undefined },
      modelValue: null,
      name: null,
      disableCloseOnEsc: Boolean,
      labels: null,
      config: null,
    },
    emits: {
      "update:open": (_open: boolean) => true,
      "update:modelValue": (_currentStep: number) => true,
      skip: () => true,
      finish: () => true,
    },
  },
);

export default Tour;
