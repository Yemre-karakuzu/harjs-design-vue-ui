import { defineComponent } from "vue";
import type { SlotsType } from "vue";
import type IProps from "./IProps";
import type { BreadcrumbItem, IBreadcrumbSlots } from "./IProps";
import "../../../assets/css/components/navigation/breadcrumb/styles.css";
import CrumbControl from "./CrumbControl";
import Menu from "./Menu";
import { getTrail, toEntry } from "./helpers";
import type { BreadcrumbEntry } from "./helpers";
import { Icon } from "../../icons";
import SLOTS from "../../../libs/infrastructure/shared/SLOTS";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IBreadcrumbLocale from "../../../libs/core/application/locales/breadcrumb/IBreadcrumbLocale";
import BreadcrumbTR from "../../../libs/core/application/locales/breadcrumb/tr";
import BreadcrumbEN from "../../../libs/core/application/locales/breadcrumb/en";

const Breadcrumb = defineComponent(
  (props: IProps, { slots }) => {
    // hooks
    const { t } = useTranslation<IBreadcrumbLocale>(() => String(props.config?.locale ?? "tr"), {
      tr: BreadcrumbTR,
      en: BreadcrumbEN,
    });

    return () => {
      // variables
      const { items, maxItems } = props;
      if (!items?.length) return null;

      const current = items[items.length - 1];
      const { head, hidden, tail } = getTrail(items, maxItems);

      // methods
      const renderSeparator = () => (
        <span class="separator" aria-hidden="true">
          {SLOTS.Resolve(slots.separator, props.separator)}
        </span>
      );

      const renderCrumb = ({ item, key }: BreadcrumbEntry, isFirst: boolean) => {
        const isCurrent = item === current;
        const menu = isCurrent ? undefined : item.menu;

        return (
          <li
            key={key}
            class={[
              "item",
              { "is-current": isCurrent, "is-disabled": item.disabled, "has-menu": Boolean(menu?.length) },
            ]}
            aria-current={isCurrent ? "page" : undefined}
          >
            {isFirst ? null : renderSeparator()}
            <span class="crumb">
              <CrumbControl item={item} current={isCurrent} />
              {menu?.length ? (
                <Menu
                  label={t("Breadcrumb.RelatedPages")}
                  items={menu.map(toEntry)}
                  icon={<Icon icon="ChevronDown" size={12} />}
                />
              ) : null}
            </span>
          </li>
        );
      };

      return (
        <nav class="har-breadcrumb" aria-label={t("Breadcrumb.Label")}>
          <ol>
            {head.map((entry, index) => renderCrumb(entry, index === 0))}
            {hidden.length > 0 ? (
              <li key="breadcrumb-overflow" class="item is-overflow">
                {renderSeparator()}
                <Menu label={t("Breadcrumb.HiddenPages")} items={hidden}>
                  {() => "…"}
                </Menu>
              </li>
            ) : null}
            {tail.map((entry) => renderCrumb(entry, false))}
          </ol>
        </nav>
      );
    };
  },
  {
    name: "Breadcrumb",
    props: {
      items: { type: Array, default: () => [] },
      separator: { default: "/" },
      maxItems: null,
      config: null,
    },
    slots: Object as SlotsType<IBreadcrumbSlots>,
  },
);

export type { BreadcrumbItem };
export default Breadcrumb;
