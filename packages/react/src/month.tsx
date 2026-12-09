'use client';
import { forwardRef, useImperativeHandle, useRef, useState, type HTMLAttributes } from 'react';
import { core } from './core.js';
import type { CategoryTone } from './data.js';
import { useInsEvent, useIsoLayoutEffect, useLatest } from './util.js';

/* The month plugin from data: a month, a week or a day with its events. The plugin draws the calendar, its header and its moves, so nothing inside is React's; the events are handed over with `Insiyab.month(el, { events })` and again whenever they change. The date and the view are controlled or not, as an input's value is: a move the plugin makes is reported, and put back if the page keeps its own. No dragging. Needs insiyab-month.js (and its stylesheet). */

export interface MonthEvent {
  /** ISO day, `2026-09-14`. */
  date: string;
  title: string;
  /** With no `href`, an id makes the event a button and `onEventClick` hears it. */
  id?: string;
  /** `14:30`; leave it out for an all-day event. */
  time?: string;
  /** Minutes, for the week and day views; 60 by default. */
  duration?: number;
  tone?: 'ok' | 'warn' | 'bad' | 'info' | CategoryTone;
  /** The event is a link. */
  href?: string;
  /** A class of your own on its chip: a tone of your own, say. */
  className?: string;
}

export type MonthView = 'month' | 'week' | 'day';

export interface MonthCalendarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  events: MonthEvent[];
  /** The day shown: its month, its week or itself. ISO, `2026-09-14`. */
  date?: string;
  defaultDate?: string;
  onDateChange?: (date: string) => void;
  view?: MonthView;
  defaultView?: MonthView;
  onViewChange?: (view: MonthView) => void;
  /** The hours the week and day views show: `[8, 17]`. 6 to 18 by default. */
  workHours?: [number, number];
  /** The header's month/week/day switch; on by default. */
  viewSwitch?: boolean;
  /** The header's work-hours toggle in the week and day views; on by default. */
  hoursSwitch?: boolean;
  onEventClick?: (event: MonthEvent) => void;
  /** A press on a day (or, in the week and day views, on an hour) that is not on an event. */
  onDayClick?: (date: string, time?: string) => void;
}

function today(): string {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export const MonthCalendar = forwardRef<HTMLDivElement, MonthCalendarProps>(function MonthCalendar(
  { events, date, defaultDate, onDateChange, view, defaultView = 'month', onViewChange, workHours, viewSwitch = true, hoursSwitch = true, onEventClick, onDayClick, className, ...rest },
  ref
) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  const [, force] = useState(0);
  const first = useRef({ date: date ?? defaultDate ?? today(), view: view ?? defaultView });
  const ready = useRef(false);
  const latest = useLatest({ date, view });
  const cls = ['ins-month', className].filter(Boolean).join(' ');
  const hours = workHours ? `${workHours[0]}-${workHours[1]}` : null;
  const eventsKey = JSON.stringify(events);

  /* The box's own attributes, written here rather than rendered: the plugin draws every `.ins-month` it finds, and a server-rendered one drawn before React hydrates would no longer match. */
  useIsoLayoutEffect(() => {
    const box = el.current;
    if (!box) return;
    box.className = cls;
    const set = (name: string, v: string | null) => (v === null ? box.removeAttribute(name) : box.setAttribute(name, v));
    set('data-ins-day-hours', hours);
    set('data-ins-view-switch', viewSwitch ? null : 'off');
    set('data-ins-hours-switch', hoursSwitch ? null : 'off');
    if (ready.current) core()?.month?.(box);
  }, [cls, hours, viewSwitch, hoursSwitch]);

  /* The events, handed over once mounted and whenever they change; the first time, with the date and the view, so the calendar is drawn once. */
  useIsoLayoutEffect(() => {
    const box = el.current, api = core();
    if (!box || !api?.month) return;
    if (!ready.current) {
      ready.current = true;
      api.month(box, { date: first.current.date, view: first.current.view, events });
    } else {
      api.month(box, { events });
    }
  }, [eventsKey]);

  /* A controlled date or view the plugin moved away from is put back. */
  useIsoLayoutEffect(() => {
    const box = el.current, api = core();
    if (!box || !api?.month || !ready.current) return;
    const want: { date?: string; view?: MonthView } = {};
    if (date !== undefined && box.getAttribute('data-ins-date') !== date) want.date = date;
    if (view !== undefined && (box.getAttribute('data-ins-view') || 'month') !== view) want.view = view;
    if (want.date || want.view) api.month(box, want);
  });

  const mine = (d: { el: Element }) => d.el === el.current;
  const moved = () => {
    const box = el.current;
    const now = box?.getAttribute('data-ins-date');
    if (now && now !== latest.current.date) onDateChange?.(now);
    force((n) => n + 1);
  };
  useInsEvent<{ el: Element }>('ins:month', moved, mine);
  useInsEvent<{ el: Element }>('ins:month-date', moved, mine);
  useInsEvent<{ el: Element; view: MonthView }>(
    'ins:month-view',
    (d) => {
      if (d.view !== latest.current.view) onViewChange?.(d.view);
      moved();
    },
    mine
  );
  useInsEvent<{ el: Element; event: MonthEvent }>('ins:month-event', (d) => onEventClick?.(d.event), mine);
  useInsEvent<{ el: Element; date: string; time?: string }>('ins:month-day', (d) => onDayClick?.(d.date, d.time), mine);
  return <div ref={el} {...rest} />;
});
