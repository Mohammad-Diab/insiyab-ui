'use client';
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode
} from 'react';
import type { ComboOption } from './pickers.js';
import { useStrings } from './provider.js';
import { cx, useInsEvent, useInsId } from './util.js';

/* ------------------------------------------------------------------ chip */

export interface ChipProps extends HTMLAttributes<HTMLElement> {
  /** The × that takes it away. Without it the chip has no ×. */
  onRemove?: () => void;
  /** The ×'s name for a screen reader: «إزالة» and the chip's text by default. */
  removeLabel?: string;
  /** The value it stands for, when its text is not (`data-value`). */
  value?: string;
  /** A chip that switches on and off (a filter): `aria-pressed`, on a `<button>`. */
  pressed?: boolean;
  /** `button` for a chip that is pressed; a `span` by default. */
  as?: ElementType;
}

/* A small value the person acts on: a filter they remove, an option they switch, a tag. The core runs the × (focus moves on to the next chip), and asks first with `ins:chip-remove`: this component says no there and calls `onRemove` instead, so the chip leaves when the page's own list of chips says so, not before. */
export const Chip = forwardRef<HTMLElement, ChipProps>(function Chip({ onRemove, removeLabel, value, pressed, as, className, children, ...rest }, ref) {
  const s = useStrings();
  const el = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  useInsEvent<{ el: Element; value: string }>(
    'ins:chip-remove',
    (_, event) => {
      event.preventDefault();
      onRemove?.();
    },
    (d) => d.el === el.current
  );
  const Tag: ElementType = as ?? (pressed !== undefined ? 'button' : 'span');
  const text = typeof children === 'string' || typeof children === 'number' ? String(children) : '';
  return (
    <Tag
      ref={el}
      className={cx('ins-chip', className)}
      data-value={value}
      aria-pressed={pressed}
      type={Tag === 'button' ? 'button' : undefined}
      {...rest}
    >
      {children}
      {onRemove && <button type="button" className="ins-chip-x" aria-label={removeLabel ?? (text ? s.remove + ' ' + text : s.remove)} />}
    </Tag>
  );
});

export interface ChipsProps extends HTMLAttributes<HTMLDivElement> {
  /** Names the set, for a screen reader; it gets `role="group"` with it. */
  label?: string;
}
/* A row of chips that wraps. */
export const Chips = forwardRef<HTMLDivElement, ChipsProps>(function Chips({ label, className, ...rest }, ref) {
  return <div ref={ref} className={cx('ins-chips', className)} role={label ? 'group' : undefined} aria-label={label} {...rest} />;
});

/* ------------------------------------------------------------------ tags */

export interface TagsProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'name'> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (values: string[]) => void;
  /** What can be chosen: a multi-select. Without it, whatever is typed becomes a tag (Enter or a comma). */
  options?: ComboOption[];
  /** Typed text is taken as well as the options (`data-ins-free`). */
  free?: boolean;
  /** Each value is sent under this name, one hidden input per chip. */
  name?: string;
  /** No more than this many. */
  max?: number;
  /** Shown when nothing in the list matches. */
  emptyText?: ReactNode;
  className?: string;
  style?: CSSProperties;
  inputClassName?: string;
}

/* Several values in one field (`.ins-tags`): chips and the box after them, with the autocomplete's matching when there are options. The chips are React's, drawn from `value`; the core reads the keys (Enter, a comma, Backspace, the list) and says what was added or removed, and the chip it adds itself makes way for React's. */
export const Tags = forwardRef<HTMLInputElement, TagsProps>(function Tags(
  { value, defaultValue, onValueChange, options, free, name, max, emptyText, className, style, inputClassName, ...rest },
  ref
) {
  const s = useStrings();
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const values = value ?? own;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const listId = useInsId() + '-list';
  const mine = useRef(new WeakSet<Element>());
  const keep = useCallback((node: HTMLElement | null) => {
    if (node) mine.current.add(node);
  }, []);
  const latest = useRef(values);
  latest.current = values;

  const change = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  useInsEvent<{ el: Element; values: string[]; added?: string; removed?: string }>(
    'ins:tags',
    (d) => {
      if (d.added === undefined) return;
      /* The chip the core made is not React's: it goes, and React draws its own. */
      for (const chip of Array.from(box.current?.querySelectorAll(':scope > .ins-chip') ?? [])) {
        if (!mine.current.has(chip)) chip.remove();
      }
      if (!latest.current.includes(d.added)) change([...latest.current, d.added]);
    },
    (d) => d.el === box.current
  );

  const labelOf = (v: string) => options?.find((o) => o.value === v)?.label ?? v;
  return (
    <div
      ref={box}
      className={cx('ins-tags', options && 'ins-combo', className)}
      style={style}
      data-ins-free={free ? '' : undefined}
      data-ins-max={max}
    >
      {values.map((v) => (
        <Chip
          key={v}
          ref={keep}
          value={name ? undefined : v}
          removeLabel={s.remove + ' ' + labelOf(v)}
          onRemove={() => change(latest.current.filter((x) => x !== v))}
        >
          {labelOf(v)}
          {name && <input type="hidden" name={name} value={v} />}
        </Chip>
      ))}
      <input
        ref={input}
        className={cx('ins-tags-input', inputClassName)}
        autoComplete="off"
        {...rest}
        role={options ? 'combobox' : rest.role}
        aria-autocomplete={options ? 'list' : undefined}
        aria-controls={options ? listId : undefined}
        aria-expanded={options ? 'false' : undefined}
      />
      {options && (
        <ul className="ins-combo-list" id={listId} role="listbox" aria-multiselectable="true">
          {options.map((o, i) => {
            const on = values.includes(o.value);
            return (
              <li key={o.value} className="ins-combo-option" data-value={o.value} id={listId + '-' + i} role="option" aria-selected={on} data-ins-chosen={on ? '' : undefined}>
                {o.label}
              </li>
            );
          })}
          {emptyText != null && (
            <li className="ins-combo-empty" role="presentation" hidden>
              {emptyText}
            </li>
          )}
        </ul>
      )}
    </div>
  );
});
