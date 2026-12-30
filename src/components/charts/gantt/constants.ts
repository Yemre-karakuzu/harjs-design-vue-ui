import type { GanttTaskStatus } from "./IProps";
import type IGanttLocale from "../../../libs/core/application/locales/gantt/IGanttLocale";

export const STATUS_KEY: Record<GanttTaskStatus, keyof IGanttLocale> = {
  planned: "Gantt.Status.Planned",
  released: "Gantt.Status.Released",
  "in-progress": "Gantt.Status.InProgress",
  completed: "Gantt.Status.Completed",
  paused: "Gantt.Status.Paused",
  cancelled: "Gantt.Status.Cancelled",
  delayed: "Gantt.Status.Delayed",
};
