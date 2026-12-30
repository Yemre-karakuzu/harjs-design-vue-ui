import { defineComponent } from "vue";
import type { GanttZoomLevel } from "../IProps";
import { resolveGanttLanguage, ZOOM_ORDER } from "../helpers";
import Button from "../../../form/button";
import Input from "../../../form/input";
import Select from "../../../form/select";
import type { Option } from "../../../../libs/infrastructure/types";
import useTranslation from "../../../../libs/core/application/hooks/useTranslation";
import type IGanttLocale from "../../../../libs/core/application/locales/gantt/IGanttLocale";
import GanttTR from "../../../../libs/core/application/locales/gantt/tr";
import GanttEN from "../../../../libs/core/application/locales/gantt/en";

interface IProps {
  title?: string;
  description?: string;
  zoom: GanttZoomLevel;
  canUndo: boolean;
  canRedo: boolean;
  searchQuery: string;
  showFilters: boolean;
  locale?: Intl.LocalesArgument;
  onZoomChange?: (zoom: GanttZoomLevel) => void;
  onToday?: () => void;
  onFit?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onSearchChange?: (query: string) => void;
  onToggleFilters?: () => void;
}

const ZOOM_KEY: Record<GanttZoomLevel, keyof IGanttLocale> = {
  hour: "Gantt.Zoom.Hour",
  "4hour": "Gantt.Zoom.FourHour",
  day: "Gantt.Zoom.Day",
  week: "Gantt.Zoom.Week",
  month: "Gantt.Zoom.Month",
  quarter: "Gantt.Zoom.Quarter",
};

const GanttToolbar = defineComponent(
  (props: IProps, { emit }) => {
    // hooks
    const { t } = useTranslation<IGanttLocale>(() => resolveGanttLanguage(props.locale), {
      tr: { ...GanttTR },
      en: { ...GanttEN },
    });

    return () => {
      // variables
      const zoomOptions: Option[] = ZOOM_ORDER.map((level) => ({ value: level, text: t(ZOOM_KEY[level]) }));

      return (
        <div class="har-gantt-toolbar" role="toolbar" aria-label={t("Gantt.Toolbar.Label")}>
          <div class="har-gantt-toolbar-leading">
            {(props.title || props.description) && (
              <div class="har-gantt-toolbar-titles">
                {props.title && <span class="har-gantt-title">{props.title}</span>}
                {props.description && <span class="har-gantt-description">{props.description}</span>}
              </div>
            )}
          </div>

          <div class="har-gantt-toolbar-actions">
            <div class="har-gantt-toolbar-field">
              <Select
                size="sm"
                variant="outlined"
                color="gray"
                placeholder={t("Gantt.Toolbar.Zoom")}
                options={zoomOptions}
                modelValue={zoomOptions.find((option) => option.value === props.zoom)}
                onUpdate:modelValue={(option: Option | undefined) => {
                  if (option?.value) emit("zoomChange", String(option.value) as GanttZoomLevel);
                }}
                config={{ clear: false, locale: resolveGanttLanguage(props.locale) }}
              />
            </div>

            <Button variant="outlined" color="gray" size="sm" onClick={() => emit("today")}>
              {() => t("Gantt.Toolbar.Today")}
            </Button>
            <Button variant="outlined" color="gray" size="sm" onClick={() => emit("fit")}>
              {() => t("Gantt.Toolbar.Fit")}
            </Button>
            <Button variant="outlined" color="gray" size="sm" disabled={!props.canUndo} onClick={() => emit("undo")}>
              {() => t("Gantt.Toolbar.Undo")}
            </Button>
            <Button variant="outlined" color="gray" size="sm" disabled={!props.canRedo} onClick={() => emit("redo")}>
              {() => t("Gantt.Toolbar.Redo")}
            </Button>
            <Button
              variant={props.showFilters ? "filled" : "outlined"}
              color={props.showFilters ? "blue" : "gray"}
              size="sm"
              aria-pressed={props.showFilters}
              onClick={() => emit("toggleFilters")}
            >
              {() => t("Gantt.Toolbar.Filters")}
            </Button>

            <div class="har-gantt-toolbar-search">
              <Input
                size="sm"
                variant="outlined"
                color="gray"
                modelValue={props.searchQuery}
                onUpdate:modelValue={(value: string | number) => emit("searchChange", String(value))}
                placeholder={t("Gantt.Toolbar.Search")}
                aria-label={t("Gantt.Toolbar.Search.Label")}
              />
            </div>
          </div>
        </div>
      );
    };
  },
  {
    name: "GanttToolbar",
    props: {
      title: String,
      description: String,
      zoom: { type: String as unknown as () => GanttZoomLevel, required: true },
      canUndo: Boolean,
      canRedo: Boolean,
      searchQuery: { type: String, default: "" },
      showFilters: Boolean,
      locale: null,
    },
    emits: {
      zoomChange: (_zoom: GanttZoomLevel) => true,
      today: () => true,
      fit: () => true,
      undo: () => true,
      redo: () => true,
      searchChange: (_query: string) => true,
      toggleFilters: () => true,
    },
  },
);

export default GanttToolbar;
