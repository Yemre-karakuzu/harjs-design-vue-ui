import { defineComponent } from "vue";
import type { CSSProperties, SlotsType } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/data-display/badge/styles.css";
import BadgeRibbon from "./Ribbon";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import Utils from "../../../libs/infrastructure/shared/Utils";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";
import { DEFAULT_OVERFLOW_COUNT, formatBadgeCount, shouldShowBadgeCount } from "./helpers";

type MarkOptions = {
  className: (string | undefined)[];
  style?: CSSProperties;
  dot?: boolean;
  label?: string;
};

const renderMark = ({ className, style, dot, label }: MarkOptions) => (
  <span class={className} style={style} aria-hidden={dot || undefined}>
    {dot ? <span class="har-badge-dot" /> : <span class="har-badge-count">{label}</span>}
  </span>
);

const BadgeBase = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const { variant, status, color, size, border, text, count, dot, icon, disabled, config } = props;
      const children = slots.default?.();
      const iconPosition = icon?.position ?? "start";
      const hasText = !Utils.IsNullOrEmpty(text);
      const hasIcon = Boolean(icon?.element);
      const showCount = shouldShowBadgeCount(count, config?.showZero);
      const markLabel = showCount
        ? formatBadgeCount(count as number | string, config?.overflowCount ?? DEFAULT_OVERFLOW_COUNT)
        : undefined;
      const interactive = Boolean(props.onClick);
      const label = hasText && props.upperCase ? text!.toLocaleUpperCase() : text;
      // color verilirse palet rengi, yoksa durum tonu sınıf olarak eklenir
      const countTone = color ? undefined : (status ?? "danger");
      const statusTone = color ? undefined : (status ?? "secondary");
      const pulse = !color && status === "information";
      const offset = config?.offset;

      // methods
      const getMarkClassName = (tone: IProps["status"], extra?: string) => [
        "har-badge",
        ...Utils.GetClassName("filled", tone, color, border, size, undefined, extra),
        dot || (!showCount && !hasIcon) ? "dot" : undefined,
        disabled ? "disabled" : undefined,
        pulse ? "pulse" : undefined,
      ];

      if (!SLOTS.IsEmpty(children)) {
        return (
          <span class={["har-badge-host", disabled ? "disabled" : undefined]}>
            {children}
            {dot || showCount
              ? renderMark({
                  className: getMarkClassName(countTone, "overlay"),
                  style: offset
                    ? { transform: `translate(50%, -50%) translate(${offset[0]}px, ${offset[1]}px)` }
                    : undefined,
                  dot,
                  label: markLabel,
                })
              : null}
          </span>
        );
      }

      if (!hasIcon && (dot || showCount || hasText || status)) {
        if (showCount && !hasText && !dot) {
          return renderMark({ className: getMarkClassName(countTone), label: markLabel });
        }

        const _statusClassName = [
          "har-badge-status",
          ...Utils.GetClassName(undefined, statusTone, undefined, undefined, size),
          disabled ? "disabled" : undefined,
          pulse ? "pulse" : undefined,
        ];

        return (
          <span class={_statusClassName} aria-disabled={disabled || undefined}>
            {renderMark({ className: getMarkClassName(statusTone), dot: dot || !showCount, label: markLabel })}
            {hasText ? <span class="label">{label}</span> : null}
          </span>
        );
      }

      const _tokenClassName = [
        "har-badge",
        "token",
        ...Utils.GetClassName(variant ?? "surface", statusTone, undefined, border, size),
        hasIcon ? `icon-${iconPosition}` : undefined,
        hasIcon && !hasText ? "icon-only" : undefined,
        disabled ? "disabled" : undefined,
        interactive ? "interactive" : undefined,
      ];

      const body = [
        hasIcon && iconPosition === "start" ? <span class="icon">{icon!.element}</span> : null,
        hasText ? <span class="label">{label}</span> : null,
        hasIcon && iconPosition === "end" ? <span class="icon">{icon!.element}</span> : null,
      ];

      if (interactive) {
        return (
          <button type="button" class={_tokenClassName} disabled={disabled} onClick={props.onClick}>
            {body}
          </button>
        );
      }

      return (
        <span class={_tokenClassName} aria-disabled={disabled || undefined}>
          {body}
        </span>
      );
    },
  {
    name: "Badge",
    props: {
      variant: null,
      status: null,
      color: null,
      size: { default: "md" },
      border: { default: () => ({ radius: "full" as const }) },
      text: null,
      count: null,
      dot: Boolean,
      icon: null,
      upperCase: Boolean,
      disabled: Boolean,
      config: null,
      // Bildirilir, çünkü tıklanabilir rozet span yerine button olarak render edilir
      onClick: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

const Badge = Object.assign(BadgeBase, { Ribbon: BadgeRibbon });

export default Badge;
