import { computed, defineComponent, inject, ref, watch } from "vue";
import type IProps from "./IProps";
import "../../../assets/css/components/navigation/pagination/styles.css";
import { ConfigContext, createDefaultConfig } from "../../../libs/core/application/contexts/Config";
import Button from "../../form/button";
import Input from "../../form/input/Input";
import PageSize from "./PageSize";
import { Icon } from "../../icons";
import type { Icons, Option } from "../../../libs/infrastructure/types";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type IPaginationLocale from "../../../libs/core/application/locales/pagination/IPaginationLocale";
import PaginationTR from "../../../libs/core/application/locales/pagination/tr";
import PaginationEN from "../../../libs/core/application/locales/pagination/en";
import { getPageSizeOptions, getPaginationRange, getRecordRange, optionFor, parsePageJump } from "./helpers";

const Pagination = defineComponent(
  (props: IProps, { emit }) => {
    // hooks
    const { config } = inject(ConfigContext, createDefaultConfig, true);
    const { t } = useTranslation<IPaginationLocale>(() => String(props.locale ?? "tr"), {
      tr: PaginationTR,
      en: PaginationEN,
    });

    // states
    const pageSize = ref(props.perPage ?? config.value.perPage);

    // variables
    const totalPageCount = computed(() =>
      props.totalRecords === 0 ? 0 : Math.ceil(props.totalRecords / pageSize.value),
    );
    const activePage = computed(() =>
      totalPageCount.value === 0 ? 1 : Math.min(Math.max(props.modelValue || 1, 1), totalPageCount.value),
    );

    // states
    const jumpValue = ref(String(activePage.value));

    // methods
    const change = (page: number) => {
      emit("update:modelValue", page);
      emit("change", page, pageSize.value);
    };

    const goTo = (page: number) => {
      // Yüklenirken ya da sayfa aralığının dışında işlem yapılmaz
      if (props.loading || page < 1 || page > totalPageCount.value) return;
      change(page);
    };

    const resetJump = () => {
      jumpValue.value = String(activePage.value);
    };

    const submitJump = () => {
      const next = parsePageJump(jumpValue.value, totalPageCount.value);
      if (next === null) resetJump();
      else goTo(next);
    };

    const handlePageSize = (option: Option) => {
      pageSize.value = Number(option.value);
      emit("update:perPage", pageSize.value);
      // Boyut değişince eski sayfa numarası başka kayıtları gösterir; ilk sayfaya dönülür
      change(1);
    };

    const handlePagerKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (!(event.target instanceof HTMLButtonElement)) return;
      event.preventDefault();
      goTo(event.key === "ArrowLeft" ? activePage.value - 1 : activePage.value + 1);
    };

    const handleJumpKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      if (event.key === "Enter") submitJump();
      else resetJump();
    };

    const renderPager = (kind: string, icon: Icons, label: string, isDisabled: boolean, page: number) => (
      <li class={[kind, isDisabled ? "passive" : undefined]}>
        <Button
          variant="borderless"
          color="gray"
          size="sm"
          shape="square"
          disabled={isDisabled || props.loading}
          aria-label={label}
          aria-disabled={isDisabled || props.loading}
          icon={{ element: <Icon icon={icon} size={16} fill="currentColor" /> }}
          onClick={() => goTo(page)}
        />
      </li>
    );

    const renderPage = (page: number) => {
      // variables
      const isCurrent = page === activePage.value;

      return (
        <li key={page} class={["page-number", isCurrent ? "selection-page" : undefined]}>
          <Button
            variant={isCurrent ? "filled" : "borderless"}
            color={isCurrent ? "primary" : "gray"}
            size="sm"
            disabled={props.loading}
            aria-label={t(isCurrent ? "Pagination.Page.Current" : "Pagination.Page", page)}
            aria-current={isCurrent ? "page" : undefined}
            onClick={() => goTo(page)}
          >
            {() => String(page)}
          </Button>
        </li>
      );
    };

    const renderPages = () => {
      // variables
      const page = activePage.value;
      const count = totalPageCount.value;
      const range = getPaginationRange(page, count);

      return (
        <ul onKeydown={handlePagerKeyDown}>
          {props.showFirstLast ? renderPager("first", "CaretDoubleLeft", t("Pagination.First"), page <= 1, 1) : null}
          {renderPager("previous", "CaretLeft", t("Pagination.Previous"), page <= 1, page - 1)}

          {range.map((token, index) => {
            if (token !== "ellipsis") return renderPage(token);

            const kind = range[index - 1] === 1 ? "start-ellipsis" : "end-ellipsis";
            return (
              <li key={kind} class={kind} aria-hidden="true">
                <span>…</span>
              </li>
            );
          })}

          <li class="page-status" aria-hidden="true">
            <span>
              {page} / {count}
            </span>
          </li>

          {renderPager("next", "CaretRight", t("Pagination.Next"), page >= count, page + 1)}
          {props.showFirstLast
            ? renderPager("last", "CaretDoubleRight", t("Pagination.Last"), page >= count, count)
            : null}
        </ul>
      );
    };

    const renderQuickJumper = () => (
      <div class="quick-jumper">
        <span class="quick-jumper-label">{t("Pagination.GoTo")}</span>
        <Input
          variant="outlined"
          color="gray"
          size="sm"
          inputmode="numeric"
          autocomplete="off"
          disabled={props.loading}
          aria-label={t("Pagination.GoTo")}
          modelValue={jumpValue.value}
          onUpdate:modelValue={(value: string) => {
            jumpValue.value = value;
          }}
          onKeydown={handleJumpKeyDown}
          onBlur={resetJump}
        />
        <span class="quick-jumper-of">{t("Pagination.GoTo.Of", totalPageCount.value)}</span>
      </div>
    );

    // effects
    watch([() => props.perPage, config], () => {
      pageSize.value = props.perPage ?? config.value.perPage;
    });
    watch(activePage, resetJump);

    return () => {
      // variables
      const { totalRecords, loading } = props;
      const allLabel = t("Pagination.PerPage.All");
      const records = getRecordRange(activePage.value, pageSize.value, totalRecords);
      const hasPages = totalPageCount.value > 1;

      return (
        <nav
          class={["har-pagination", loading ? "is-loading" : undefined]}
          aria-label={t("Pagination.Label")}
          aria-busy={loading}
        >
          <div class="meta">
            <PageSize
              label={t("Pagination.PerPage")}
              value={optionFor(pageSize.value, allLabel, totalRecords)}
              options={getPageSizeOptions(pageSize.value, allLabel, totalRecords)}
              disabled={loading}
              onChange={handlePageSize}
            />

            {props.showTotal ? (
              <span class="total">
                {totalRecords === 0
                  ? t("Pagination.NoResults")
                  : t("Pagination.Total", records.start, records.end, totalRecords)}
              </span>
            ) : null}
          </div>

          {hasPages ? renderPages() : null}
          {hasPages && props.showQuickJumper ? renderQuickJumper() : null}
        </nav>
      );
    };
  },
  {
    name: "Pagination",
    props: {
      modelValue: null,
      totalRecords: null,
      perPage: null,
      locale: null,
      showTotal: { type: Boolean, default: true },
      showQuickJumper: Boolean,
      showFirstLast: { type: Boolean, default: true },
      loading: Boolean,
    },
    emits: {
      "update:modelValue": (_page: number) => true,
      "update:perPage": (_perPage: number) => true,
      change: (_page: number, _perPage: number) => true,
    },
  },
);

export default Pagination;
