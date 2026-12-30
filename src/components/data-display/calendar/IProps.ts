import type { HTMLAttributes, VNodeChild } from "vue";
import type { View } from "../../../libs/infrastructure/types";

export type CalendarEvent = {
  start: Date;
  end: Date;
};

export type CalendarConfig = {
  locale?: Intl.LocalesArgument;
  /** Haftanın ilk günü (0: Pazar). Varsayılan: 1 (Pazartesi). */
  weekStartsOn?: number;
};

/** Görünümlerin (Gün, Hafta, Ay, Yıl) ortak prop'ları. */
export interface ICalendarViewProps {
  trackedBy: string;
  data: CalendarEvent[];
  renderItem: (item: CalendarEvent, index: number) => VNodeChild;
  date: Date;
  config?: CalendarConfig;
  /** Tarihe tıklanınca o tarihi verilen görünümde açar. */
  onOpen: (date: Date, view: View) => void;
  onEventClick: (item: CalendarEvent, index: number) => void;
}

interface IProps<T> extends HTMLAttributes {
  /** Etkinliği tanıtan alan; renk ve anahtar bu değerden üretilir. */
  trackedBy: keyof (T & CalendarEvent);
  data: (T & CalendarEvent)[];
  /** Etkinliğin görünümü; `item` slot'u verilirse o kullanılır. */
  renderItem?: (item: T & CalendarEvent, index: number) => VNodeChild;
  /** Controlled (`v-model:currentDate`) tarih. */
  currentDate?: Date;
  /** Uncontrolled başlangıç tarihi; verilmezse bugün. */
  defaultDate?: Date;
  "onUpdate:currentDate"?: (date: Date) => void;
  /** Controlled (`v-model:view`) görünüm. */
  view?: View;
  /** Uncontrolled başlangıç görünümü. Varsayılan: `Week`. */
  defaultView?: View;
  "onUpdate:view"?: (view: View) => void;
  onEventClick?: (item: T & CalendarEvent, index: number) => void;
  height?: string | number;
  config?: CalendarConfig;
}

export interface ICalendarSlots<T> {
  item?: (scope: { item: T & CalendarEvent; index: number }) => VNodeChild;
}

export default IProps;
