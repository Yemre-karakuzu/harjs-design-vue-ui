import { defineComponent } from "vue";
import type { SlotsType, VNode, VNodeChild } from "vue";
import type IProps from "./IProps";
import type { AlertMessage } from "./IProps";
import "../../../assets/css/components/feedback/alert/styles.css";
import Utils from "../../../libs/infrastructure/shared/Utils";
import { Icon } from "../../icons";
import type { Icons } from "../../../libs/infrastructure/types";
import type { IChildrenSlots } from "../../../libs/infrastructure/types/IGlobalProps";

const STATUS_ICON: Record<string, Icons> = {
  information: "Info",
  success: "CheckCircle",
  warning: "ExclamationCircle",
  danger: "XCircle",
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const emphasizeText = (text: string, terms?: string[]): VNodeChild => {
  const unique = [...new Set((terms ?? []).filter((term) => term.length > 0))];
  if (!unique.length) return text;

  // Uzun terim önce denenir; kısa olan onun içinden bir parçayı kapmasın
  const pattern = unique
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|");

  return text.split(new RegExp(`(${pattern})`, "gi")).map((part) => {
    const matched = unique.some((term) => term.toLocaleLowerCase() === part.toLocaleLowerCase());
    return matched ? <span class="har-alert-tag">{part}</span> : part;
  });
};

const renderMessages = (items: AlertMessage[], emphasize?: string[], nested = false): VNode => (
  <ul>
    {items.map((item) =>
      Array.isArray(item) ? (
        <li class="group">{renderMessages(item, emphasize, true)}</li>
      ) : (
        <li class={nested ? "message nested" : "message"}>{emphasizeText(item, emphasize)}</li>
      ),
    )}
  </ul>
);

const Alert = defineComponent(
  (props: IProps, { slots }) =>
    () => {
      // variables
      const { message, status, icon, emphasize, config } = props;
      const iconPosition = icon?.position ?? "start";
      const liveRole = status === "danger" || status === "warning" ? "alert" : "status";
      const mark = (
        <span class="icon" aria-hidden="true">
          {icon?.element ?? <Icon icon={STATUS_ICON[status ?? "information"] ?? "Info"} size={20} />}
        </span>
      );
      const bar =
        config?.bar === true
          ? { side: "start", size: "3" }
          : config?.bar
            ? { side: config.bar.side ?? "start", size: config.bar.size ?? "3" }
            : null;

      // refs
      const _alertClassName: string[] = [
        "har-alert",
        `icon-${iconPosition}`,
        ...Utils.GetClassName(props.variant, status, undefined, props.border),
      ];
      if (bar) _alertClassName.push("has-bar", `has-bar-${bar.side}`, `bar-size-${bar.size}`);

      let body: VNodeChild = slots.default?.();
      if (message != null && message !== "") {
        body = Array.isArray(message) ? renderMessages(message, emphasize) : <p>{emphasizeText(message, emphasize)}</p>;
      }

      return (
        <div class={_alertClassName} role={liveRole}>
          {iconPosition === "start" ? mark : null}
          <div class="body">
            {props.heading ? <span class="heading">{props.heading}</span> : null}
            {body}
          </div>
          {iconPosition === "end" ? mark : null}
        </div>
      );
    },
  {
    name: "Alert",
    props: {
      heading: null,
      message: null,
      variant: { default: "surface" },
      status: { default: "information" },
      border: { default: () => ({ radius: "8" as const }) },
      emphasize: null,
      icon: null,
      config: null,
    },
    slots: Object as SlotsType<IChildrenSlots>,
  },
);

export default Alert;
