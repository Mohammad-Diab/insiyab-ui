'use client';
import { forwardRef, useImperativeHandle, useRef, type CSSProperties, type InputHTMLAttributes, type ReactNode, type RefObject } from 'react';
import { core } from './core.js';
import { useFieldControl } from './forms.js';
import { cx, useEnhance, useInsEvent, useInsId, useIsoLayoutEffect, useOwned } from './util.js';

interface Outer {
  className?: string;
  style?: CSSProperties;
  inputClassName?: string;
}

/* ----------------------------------------------------------- autocomplete */

export interface ComboOption {
  value: string;
  label: string;
}

export interface ComboProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'name'>, Outer {
  options: ComboOption[];
  /** The name the chosen option's value is sent under, from a hidden input. */
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, label: string) => void;
  /** Shown when nothing matches what was typed. */
  emptyText?: ReactNode;
  invalid?: boolean;
}

/* The autocomplete. Its matching is the core's: hamza seats, harakat and the tatweel
   ignored, ة as ه, Arabic-Indic digits as Latin. Every role and id the core's builder
   would stamp is rendered here, so it finds nothing to change. */
export const Combo = forwardRef<HTMLInputElement, ComboProps>(function Combo(
  { options, name, value, defaultValue, onValueChange, emptyText, invalid, className, style, inputClassName, ...rest },
  ref
) {
  const f = useFieldControl({ ...rest, invalid });
  const listId = useInsId() + '-list';
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const start = value ?? defaultValue ?? '';
  const startLabel = options.find((o) => o.value === start)?.label ?? '';

  useInsEvent<{ el: Element; value: string; label: string }>('ins:combo', (d) => onValueChange?.(d.value, d.label), (d) => d.el === root.current);

  /* A value set from outside: the hidden input and the text follow it. */
  useIsoLayoutEffect(() => {
    if (value === undefined || !hidden.current || !input.current) return;
    if (hidden.current.value === value) return;
    hidden.current.value = value;
    input.current.value = options.find((o) => o.value === value)?.label ?? '';
  }, [value]);

  return (
    <div ref={root} className={cx('ins-combo', className)} style={style}>
      <input
        ref={input}
        className={cx('ins-input', inputClassName)}
        autoComplete="off"
        defaultValue={startLabel || undefined}
        {...rest}
        {...f}
        role="combobox"
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded="false"
      />
      <input ref={hidden} type="hidden" name={name} defaultValue={start || undefined} />
      <ul className="ins-combo-list" id={listId} role="listbox">
        {options.map((o, i) => (
          <li key={o.value} className="ins-combo-option" data-value={o.value} id={listId + '-' + i} role="option" aria-selected={!!startLabel && o.label === startLabel}>
            {o.label}
          </li>
        ))}
        {emptyText != null && (
          <li className="ins-combo-empty" role="presentation" hidden>
            {emptyText}
          </li>
        )}
      </ul>
    </div>
  );
});

/* -------------------------------------------------------------- the date */

export interface DateFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'min' | 'max'>,
    Outer {
  /** ISO, `2026-09-23`. */
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  onValueChange?: (iso: string, date: Date | null) => void;
  /** How the date is shown, in place of the language's long date: `yyyy-MM-dd`, `dd/MM/yyyy`, `d MMMM yyyy`. Latin digits. The form still sends ISO. */
  format?: string;
  /** `hijri` or `hijri-civil` with the Hijri plugin loaded; `gregory` to opt out of a page-wide one. */
  calendar?: string;
  /** A language other than the page's, for this field. */
  locale?: string;
  /** This is the start of a range: the id of its end field. */
  rangeEnd?: string;
  /** This is the end of a range: the id of its start field. */
  rangeStart?: string;
  invalid?: boolean;
  /** Inside the group, after the field: an addon, say. */
  children?: ReactNode;
}

const sel = (id?: string) => (id ? (id.charAt(0) === '#' ? id : '#' + id) : undefined);

/* A value given from outside, written through the core so the text and the hidden input agree; the change the core reports is this one, so it is not reported back. `setting` is the flag the event listener checks. */
function useCoreValue(input: RefObject<HTMLInputElement | null>, built: RefObject<boolean>, setting: RefObject<boolean>, value: string | undefined) {
  useIsoLayoutEffect(() => {
    const api = core();
    if (value === undefined || !built.current || !api || !input.current) return;
    if ((api.date(input.current) ?? '') === value) return;
    setting.current = true;
    try {
      api.date(input.current, value);
    } finally {
      setting.current = false;
    }
  }, [value]);
}

/* After a limit or the format changed: the field's own `min`/`max` (which React writes again) taken off, as the core takes them off when it builds, and the value written again, so the text is in the new format and the field is checked against the new limits. Quiet: the value is the same one. */
function refresh(setting: RefObject<boolean>) {
  return (el: Element) => {
    const api = core();
    el.removeAttribute('min');
    el.removeAttribute('max');
    if (!api || !el.hasAttribute('data-ins-date-ready') && !el.hasAttribute('data-ins-time-ready')) return;
    setting.current = true;
    try {
      api.date(el, api.date(el) ?? '');
    } finally {
      setting.current = false;
    }
  };
}

interface DateLikeProps extends DateFieldProps {
  kind: 'date' | 'datetime-local';
}

const DateLike = forwardRef<HTMLInputElement, DateLikeProps>(function DateLike(
  { kind, value, defaultValue, min, max, onValueChange, format, calendar, locale, rangeEnd, rangeStart, invalid, className, style, inputClassName, children, ...rest },
  ref
) {
  const f = useFieldControl({ ...rest, invalid });
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const setting = useRef(false);
  const built = useRef(false);
  const owned = useOwned(input);
  const { name, ...attrs } = rest;
  const day = (v?: string) => (v ? v.slice(0, 10) : undefined);

  /* The limits live in data attributes once built, because a text field has no `min`. */
  useEnhance(
    input,
    { 'data-ins-date': '', 'data-ins-format': format, 'data-ins-min': day(min), 'data-ins-max': day(max) },
    { scope: 'parent', onReady: () => (built.current = true), onUpdate: refresh(setting) }
  );

  useInsEvent<{ input: Element; value: string; date: Date | null }>(
    'ins:date',
    (d) => {
      if (!setting.current) onValueChange?.(d.value, d.date);
    },
    (d) => d.input === input.current
  );
  useCoreValue(input, built, setting, value);

  return (
    <div className={cx('ins-input-group', className)} style={style}>
      <input
        ref={input}
        className={cx('ins-input', inputClassName)}
        defaultValue={value ?? defaultValue}
        min={min}
        max={max}
        data-ins-calendar={calendar}
        data-ins-locale={locale}
        data-ins-date-end={sel(rangeEnd)}
        data-ins-date-start={sel(rangeStart)}
        {...attrs}
        {...f}
        type={owned('type', kind)}
        name={owned('name', name)}
      />
      {children}
    </div>
  );
});

/* The date field. Until the core builds it, and without script, it is the native date input. Built, it shows the date in the page's language (or in `format`), sends ISO from a hidden input under the same `name`, and opens the core's calendar. */
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(props, ref) {
  return <DateLike kind="date" {...props} ref={ref} />;
});

export interface DateTimeFieldProps extends Omit<DateFieldProps, 'rangeEnd' | 'rangeStart' | 'step'> {
  /** `2026-09-30T14:30`. */
  value?: string;
  defaultValue?: string;
  /** Minutes between the times offered. Five by default. */
  step?: number;
}
/* A day and a time in one field (`<input type="datetime-local" data-ins-date>`): the calendar with a time under it, and `2026-09-30T14:30` sent under the field's name. `format` covers both halves: `yyyy-MM-dd hh:mm a`. */
export const DateTimeField = forwardRef<HTMLInputElement, DateTimeFieldProps>(function DateTimeField({ step, ...props }, ref) {
  return <DateLike kind="datetime-local" step={step ? step * 60 : undefined} {...props} ref={ref} />;
});

/* ---------------------------------------------------------------- the time */

export interface TimeFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step'>, Outer {
  /** `HH:MM`, 24 hours: `14:30`. */
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  /** Minutes between the times on the wheel. Thirty by default. */
  step?: number;
  onValueChange?: (hhmm: string) => void;
  /** How the time is shown, in place of the language's own: `hh:mm a` (02:30 PM), `HH:mm`. */
  format?: string;
  invalid?: boolean;
}
/* The time field (`<input type="time" data-ins-time>`): the time in the page's language or in `format`, hour and minute wheels under it, typing read as well ("14:30", "2:30 م", "2 pm"), and `HH:MM` sent under its name. Rendered already in the `.ins-time` box the core keeps it in, so the core builds it in place. */
export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField(
  { value, defaultValue, min, max, step, onValueChange, format, invalid, className, style, inputClassName, ...rest },
  ref
) {
  const f = useFieldControl({ ...rest, invalid });
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const setting = useRef(false);
  const built = useRef(false);
  const owned = useOwned(input);
  const { name, ...attrs } = rest;

  useEnhance(
    input,
    { 'data-ins-time': '', 'data-ins-format': format, 'data-ins-min': min, 'data-ins-max': max, 'data-ins-step': step ? String(Math.max(1, Math.round(step))) : undefined },
    { scope: 'parent', onReady: () => (built.current = true), onUpdate: refresh(setting) }
  );
  useInsEvent<{ input: Element; value: string }>(
    'ins:time',
    (d) => {
      if (!setting.current) onValueChange?.(d.value);
    },
    (d) => d.input === input.current
  );
  useCoreValue(input, built, setting, value);

  return (
    <div className={cx('ins-time', className)} style={style}>
      <input
        ref={input}
        className={cx('ins-input', inputClassName)}
        defaultValue={value ?? defaultValue}
        min={min}
        max={max}
        step={step ? step * 60 : undefined}
        {...attrs}
        {...f}
        type={owned('type', 'time')}
        name={owned('name', name)}
      />
    </div>
  );
});
