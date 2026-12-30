import { Teleport, defineComponent, ref } from "vue";
import type { Column, Config, Row } from "./IProps";
import Button from "../../form/button";
import Checkbox from "../../form/checkbox";
import DnD from "../dnd";
import { COLUMNS_POPUP_WIDTH, GetColumnId } from "./Helpers";
import useAnchoredPosition from "./popup/useAnchoredPosition";
import usePopupDismiss from "./popup/usePopupDismiss";
import useTranslation from "../../../libs/core/application/hooks/useTranslation";
import type ITableLocale from "../../../libs/core/application/locales/table/ITableLocale";
import TableTR from "../../../libs/core/application/locales/table/tr";
import TableEN from "../../../libs/core/application/locales/table/en";

interface IProps {
  open: boolean;
  coordinate: { x: number; y: number };
  columns: Column[];
  visibility: Record<string, boolean>;
  pdf: Record<string, boolean>;
  config: Config<Row>;
  content: () => HTMLElement | null;
  trigger: () => Element | null;
  onClose: () => void;
  onVisibilityChange: (visibility: Record<string, boolean>) => void;
  onOrderChange: (order: string[]) => void;
  onPdfChange: (pdf: Record<string, boolean>) => void;
}

const ColumnsPopup = defineComponent(
  (props: IProps) => {
    // refs
    const _popup = ref<HTMLDivElement | null>(null);

    // hooks
    const position = useAnchoredPosition(
      () => props.open,
      () => props.coordinate,
      _popup,
    );
    const { t } = useTranslation<ITableLocale>(() => String(props.config.locale ?? "tr"), {
      tr: { ...TableTR },
      en: { ...TableEN },
    });
    usePopupDismiss({
      open: () => props.open,
      content: () => props.content(),
      inside: () => [_popup.value, props.trigger()],
      close: () => props.onClose(),
    });

    // methods
    const isVisible = (column: Column, id: string) => props.visibility[id] ?? column.isShow ?? true;
    const isPdf = (column: Column, id: string) => props.pdf[id] ?? column.pdfExport ?? true;

    const selectAll = (state: Record<string, boolean>) => ({
      ...state,
      ...Object.fromEntries(props.columns.map((column, index) => [GetColumnId(column, index), true])),
    });

    const renderColumn = (column: Column, index: number, isLastVisible: boolean, isLastPdf: boolean) => {
      const id = GetColumnId(column, index);
      const visible = isVisible(column, id);
      const pdf = isPdf(column, id);

      return (
        <div class="rows">
          <label class="name" title={column.title ?? id}>
            <Checkbox
              variant="filled"
              color="primary"
              modelValue={visible}
              disabled={visible && isLastVisible}
              size="sm"
              onUpdate:modelValue={(value) => props.onVisibilityChange({ ...props.visibility, [id]: value })}
            />
            <span>{column.title ?? id}</span>
          </label>

          {props.config.columnManagement?.pdfExport !== false ? (
            <Checkbox
              variant="filled"
              color="red"
              modelValue={pdf}
              disabled={pdf && isLastPdf}
              size="xs"
              aria-label={t("Table.Columns.Pdf.Text")}
              onUpdate:modelValue={(value) => props.onPdfChange({ ...props.pdf, [id]: value })}
            />
          ) : null}
        </div>
      );
    };

    return () => {
      if (!props.open) return null;

      // variables
      const pdfExportEnabled = props.config.columnManagement?.pdfExport !== false;
      // En az bir sütun görünür, en az biri de PDF'te kalmalı; sonuncusu kapatılamaz
      const isLastVisible =
        props.columns.filter((column, index) => isVisible(column, GetColumnId(column, index))).length <= 1;
      const isLastPdf = props.columns.filter((column, index) => isPdf(column, GetColumnId(column, index))).length <= 1;

      return (
        <Teleport to="body">
          <div
            ref={_popup}
            class={["har-table-columns-popup", pdfExportEnabled ? "has-pdf" : undefined]}
            role="dialog"
            aria-label={t("Table.Columns.Title.Text")}
            style={{
              top: `${position.value.y}px`,
              left: `${position.value.x}px`,
              width: `${COLUMNS_POPUP_WIDTH}px`,
            }}
          >
            <div class="header">
              <strong>{t("Table.Columns.Title.Text")}</strong>
              <button
                type="button"
                class="show-all"
                onClick={() => props.onVisibilityChange(selectAll(props.visibility))}
              >
                {t("Table.Columns.ShowAll.Text")}
              </button>
            </div>

            <div class="body">
              <DnD
                data={props.columns}
                itemKey={(column, index) => GetColumnId(column, index)}
                renderItem={(column, index) => renderColumn(column, index, isLastVisible, isLastPdf)}
                onUpdate:data={(columns) =>
                  props.onOrderChange(columns.map((column, index) => GetColumnId(column, index)))
                }
              />
            </div>

            <p class="hint">{t("Table.Columns.Hint.Text")}</p>

            {pdfExportEnabled ? (
              <div class="footer">
                <Button variant="surface" color="red" size="xs" onClick={() => props.onPdfChange(selectAll(props.pdf))}>
                  {() => t("Table.Columns.Pdf.SelectAll.Text")}
                </Button>
              </div>
            ) : null}
          </div>
        </Teleport>
      );
    };
  },
  {
    name: "Table.ColumnsPopup",
    props: {
      open: { type: Boolean, required: true },
      coordinate: { type: Object as unknown as () => IProps["coordinate"], required: true },
      columns: { type: Array as unknown as () => Column[], required: true },
      visibility: { type: Object as unknown as () => IProps["visibility"], required: true },
      pdf: { type: Object as unknown as () => IProps["pdf"], required: true },
      config: { type: Object as unknown as () => IProps["config"], required: true },
      content: { type: Function as unknown as () => IProps["content"], required: true },
      trigger: { type: Function as unknown as () => IProps["trigger"], required: true },
      onClose: { type: Function as unknown as () => IProps["onClose"], required: true },
      onVisibilityChange: { type: Function as unknown as () => IProps["onVisibilityChange"], required: true },
      onOrderChange: { type: Function as unknown as () => IProps["onOrderChange"], required: true },
      onPdfChange: { type: Function as unknown as () => IProps["onPdfChange"], required: true },
    },
  },
);

export default ColumnsPopup;
