'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode, type Ref } from 'react';
import { buttonClass, type ButtonVariant } from './buttons.js';
import { useStrings } from './provider.js';
import { SortableList } from './sortable.js';
import { cx, useIsoLayoutEffect } from './util.js';

/* Repeatable rows drawn by React in the repeat plugin's look: its stylesheet only, since its script clones rows from a template React would not own. */

const FIELD = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"]';
const OTHER = 'a[href], button:not([disabled]):not(.ins-sortable-handle), [tabindex="0"]';

/* Focus on a row's first field, else its first control, as the plugin does. */
function focusIn(row: Element | undefined): boolean {
  const f = row ? ((row.querySelector(FIELD) || row.querySelector(OTHER)) as HTMLElement | null) : null;
  if (!f) return false;
  f.focus();
  return true;
}

function still(): boolean {
  return document.documentElement.getAttribute('data-ins-fx') === 'off' || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* A copy of a removed row put back where it was, fields off and hidden from readers, that folds shut as the plugin's row does. */
function fold(box: Element, before: Element | null, node: HTMLElement, h: number) {
  node.querySelectorAll('input, select, textarea, button').forEach((f) => ((f as HTMLInputElement).disabled = true));
  node.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  node.removeAttribute('id');
  node.inert = true;
  node.setAttribute('aria-hidden', 'true');
  node.style.setProperty('--ins-repeat-h', h + 'px');
  node.classList.remove('is-added');
  node.classList.add('is-leaving');
  box.insertBefore(node, before);
  let done = false;
  const gone = () => { if (done) return; done = true; node.remove(); };
  node.addEventListener('animationend', gone);
  setTimeout(gone, 400);
}

export interface RepeatRow {
  index: number;
  /** `name('qty')` is `items[2][qty]` with `name="items"`; the field itself without a `name`. */
  name: (field: string) => string;
  /** `id('qty')` is `items-2-qty`. */
  id: (field: string) => string;
  /** The row's place from one, in `.ins-repeat-num`. */
  number: ReactElement;
  /** The remove button, turned off at `min`. */
  remove: ReactElement;
  /** With `sortable`: the grip; `null` otherwise. */
  handle: ReactElement | null;
}

export interface RepeatChange<T> {
  action: 'add' | 'remove' | 'move';
  item: T;
  /** Where the row is now (add, move) or was (remove). */
  index: number;
  /** A move's starting place. */
  from?: number;
}

export interface RepeatListProps<T> extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange'> {
  items: T[];
  /** A key stable across renders: a field of the item, or a function. */
  itemKey: keyof T | ((item: T) => string | number);
  /** A new row's item, for the add button. */
  create: () => T;
  /** The rows after an add, a remove or (with `sortable`) a move. */
  onItemsChange: (items: T[], change: RepeatChange<T>) => void;
  renderRow: (item: T, row: RepeatRow) => ReactNode;
  /** The list's name in the field names: `items` makes `row.name('qty')` `items[2][qty]`. */
  name?: string;
  /** The fewest rows: the remove buttons turn off there. */
  min?: number;
  /** The most rows: the add button turns off there. */
  max?: number;
  /** The add button's words, under the list; no add button without them. */
  addLabel?: ReactNode;
  /** The add button's look; `ghost` by default. */
  addVariant?: ButtonVariant;
  addClassName?: string;
  /** The remove buttons' name; «حذف الصف» by default. */
  removeLabel?: string;
  /** Rows move by a grip, dragged or from the keys (the sortable plugin). */
  sortable?: boolean;
  /** The grip's name; «اسحب لإعادة الترتيب» by default. */
  handleLabel?: string;
  /** The list's name for a screen reader. */
  label: string;
  as?: 'ol' | 'ul';
}

function keyOf<T>(item: T, itemKey: RepeatListProps<T>['itemKey']): string | number {
  return typeof itemKey === 'function' ? itemKey(item) : (item[itemKey] as unknown as string | number);
}

function RepeatListInner<T>(props: RepeatListProps<T>, ref: Ref<HTMLElement>) {
  const {
    items, itemKey, create, onItemsChange, renderRow, name, min = 0, max = Infinity, addLabel, addVariant = 'ghost', addClassName,
    removeLabel, sortable, handleLabel, label, as = 'ol', className, ...rest
  } = props;
  const s = useStrings();
  const list = useRef<HTMLElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => list.current!, []);
  const pending = useRef<{ action: 'add' | 'remove'; at: number; count: number } | null>(null);
  const ghost = useRef<{ node: HTMLElement; h: number } | null>(null);
  const [said, setSaid] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const add = () => {
    if (items.length >= max) return;
    const item = create();
    pending.current = { action: 'add', at: items.length, count: items.length };
    onItemsChange([...items, item], { action: 'add', item, index: items.length });
  };
  const remove = (index: number) => {
    if (items.length <= min) return;
    pending.current = { action: 'remove', at: index, count: items.length };
    const el = list.current?.children[index] as HTMLElement | undefined;
    ghost.current = el && !still() ? { node: el.cloneNode(true) as HTMLElement, h: el.offsetHeight } : null;
    onItemsChange(items.filter((_, i) => i !== index), { action: 'remove', item: items[index], index });
  };

  /* Once React has drawn the change: focus where the plugin puts it, a `change` for the form, and the change read out. */
  useIsoLayoutEffect(() => {
    const p = pending.current, box = list.current;
    if (!p || !box) return;
    pending.current = null;
    const g = ghost.current;
    ghost.current = null;
    if (items.length !== p.count + (p.action === 'add' ? 1 : -1)) return;
    const rows = Array.from(box.children);
    if (p.action === 'add') {
      const r = rows[rows.length - 1];
      if (r && !still()) {
        r.classList.add('is-added');
        setTimeout(() => r.classList.remove('is-added'), 400);
      }
      focusIn(r);
    } else {
      if (!document.activeElement || document.activeElement === document.body) {
        if (!focusIn(rows[p.at] ?? rows[p.at - 1]) && addBtn.current && !addBtn.current.disabled) addBtn.current.focus();
      }
      if (g) fold(box, rows[p.at] ?? null, g.node, g.h);
    }
    box.dispatchEvent(new Event('change', { bubbles: true }));
    const text = p.action === 'add' ? s.rowAdded(items.length) : s.rowRemoved(items.length);
    setSaid('');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(text), 30);
  }, [items]);

  const idBase = (name ?? 'row').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  const atMin = items.length <= min;
  const row = (index: number, handle: ReactElement | null): RepeatRow => ({
    index,
    name: (field) => (name ? `${name}[${index}][${field}]` : field),
    id: (field) => `${idBase}-${index}-${field}`,
    number: <span className="ins-repeat-num">{index + 1}</span>,
    remove: <button type="button" className="ins-repeat-remove" aria-label={removeLabel ?? s.removeRow} disabled={atMin} onClick={() => remove(index)} />,
    handle
  });

  const Tag = as;
  const body = sortable ? (
    <SortableList
      ref={list}
      as={as}
      className={cx('ins-repeat', className)}
      itemClassName="ins-repeat-row"
      label={label}
      items={items}
      itemKey={itemKey}
      handle
      handleLabel={handleLabel}
      renderItem={(item, st) => renderRow(item, row(st.index, st.handle))}
      onReorder={(next, mv) => onItemsChange(next, { action: 'move', item: mv.item, index: mv.to, from: mv.from })}
      {...rest}
    />
  ) : (
    <Tag ref={list as never} className={cx('ins-repeat', className)} aria-label={label} {...rest}>
      {items.map((item, index) => (
        <li key={keyOf(item, itemKey)} className="ins-repeat-row">
          {renderRow(item, row(index, null))}
        </li>
      ))}
    </Tag>
  );
  return (
    <>
      {body}
      {addLabel != null && (
        <button ref={addBtn} type="button" className={buttonClass({ variant: addVariant }, 'ins-mt-3', addClassName)} disabled={items.length >= max} onClick={add}>
          {addLabel}
        </button>
      )}
      <span className="ins-sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </span>
    </>
  );
}

/** Rows the user adds and removes (and, with `sortable`, moves), in the repeat plugin's look; `items` and `onItemsChange` keep them. */
export const RepeatList = forwardRef(RepeatListInner) as <T>(props: RepeatListProps<T> & { ref?: Ref<HTMLElement> }) => ReactElement;
