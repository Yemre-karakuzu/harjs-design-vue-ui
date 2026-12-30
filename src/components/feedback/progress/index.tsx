import { defineComponent, useId } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/feedback/progress/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";
import { getProgressColor, normalizeProgressValue } from "./helpers";

const Progress = defineComponent(
  (props: IProps) => {
    // hooks
    const shineGradientId = `har-progress-shine-${useId()}`;

    return () => {
      // variables
      const normalized = normalizeProgressValue(props.value);
      const color = getProgressColor(props.value, props.color, props.reverse, props.config?.autoColor);
      const percentLabel = `${Math.round(normalized)}%`;

      // refs
      const _colorClassName = Utils.GetClassName(undefined, undefined, color, { radius: "full" }, props.size);
      const _progressClassName = [
        "har-progress",
        `type-${props.type}`,
        props.isVisibleValue ? "is-visible-value" : undefined,
        normalized <= 0 ? "is-idle" : undefined,
        normalized >= 100 ? "is-complete" : undefined,
        ..._colorClassName,
      ];

      return (
        <div
          class={_progressClassName}
          style={{ "--har-progress-value": String(normalized) }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(normalized)}
        >
          {props.type === "circle" ? (
            <>
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <defs>
                  <linearGradient id={shineGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="var(--color-text-on-dark)" stop-opacity="0" />
                    <stop offset="50%" stop-color="var(--color-text-on-dark)" stop-opacity="0.5" />
                    <stop offset="100%" stop-color="var(--color-text-on-dark)" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <circle class="bar" cx="18" cy="18" r="16" pathLength="100" />
                <circle class="value" cx="18" cy="18" r="16" pathLength="100" />
                <circle class="shine" cx="18" cy="18" r="16" pathLength="100" stroke={`url(#${shineGradientId})`} />
              </svg>
              <span class="percent">{percentLabel}</span>
            </>
          ) : (
            <>
              <div class={["bar", ..._colorClassName]} aria-hidden="true" />
              <div class={["value", ..._colorClassName]} aria-hidden="true">
                <span class="shine" />
                <span>{percentLabel}</span>
              </div>
            </>
          )}
        </div>
      );
    };
  },
  {
    name: "Progress",
    props: {
      value: { required: true },
      reverse: Boolean,
      isVisibleValue: Boolean,
      color: null,
      size: { default: "md" },
      type: { default: "line" },
      config: null,
    },
  },
);

export default Progress;
