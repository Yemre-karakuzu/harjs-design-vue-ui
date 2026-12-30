import { computed, inject } from "vue";
import type { ComputedRef, InjectionKey } from "vue";
import type { Color } from "../../../libs/infrastructure/types";
import type { TimelineConnectorType } from "./IProps";

export interface ITimelineContext {
  color: Color;
  connectorType: TimelineConnectorType;
}

export const TimelineContext: InjectionKey<ComputedRef<ITimelineContext>> = Symbol("har-timeline");

export const useTimeline = () =>
  inject(TimelineContext, () => computed<ITimelineContext>(() => ({ color: "primary", connectorType: "solid" })), true);
