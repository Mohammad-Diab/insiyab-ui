'use client';
import {
  forwardRef,
  isValidElement,
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TableHTMLAttributes
} from 'react';
import { Empty } from './feedback.js';
import { useStrings } from './provider.js';
import { cx, generatedAttr, generatedMark, useControllable, useInsEvent, useInsId, useIsoLayoutEffect } from './util.js';

/* A table drawn from data, over the library's table classes. React owns everything in it: the order (the core's own sort is told no, so a server can sort), the selection (no `data-ins-select`, so the core does not keep it), the rows that open in place and the sections. What it draws is the markup the docs show, so the look, the selected row's marker and the stacked cards are the stylesheet's. */

export type RowKey = string | number;
/** A cell's tone, over its row's fill. */
export type CellTone = 'ok' | 'warn' | 'bad' | 'info' | 'brand' | 'mute';

export interface DataColumn<T> {
  /** The column's name: its sort key, and the field shown when there is no `render`. */
  key: string;
  header: ReactNode;
  render?: (row: T, index: number) => ReactNode;
  align?: 'start' | 'center' | 'end';
  /** The column's width: `8rem`, `20%`. */
  width?: string;
  sortable?: boolean;
  /** Figures: tabular digits, aligned on the units (`.ins-num`). */
  numeric?: boolean;
  /** On every cell of the column. */
  className?: string;
  /** Before each value once the rows stack as cards. The header, when it is text. */
  label?: string;
  /** A cell's tone (`data-ins-tone`) over its row's fill; say what it means in the cell too. */
  tone?: (row: T, index: number) => CellTone | null | undefined | false;
  /** Content the system wrote itself: the spark first in the cell, named «توليد آلي» or by the string returned. */
  generated?: (row: T, index: number) => boolean | string | null | undefined;
}

export interface DataSort {
  key: string;
  dir: 'asc' | 'desc';
}

export interface DataTableProps<T> extends Omit<TableHTMLAttributes<HTMLTableElement>, 'children' | 'onSelect'> {
  columns: DataColumn<T>[];
  rows: T[];
  /** A field of the row, or a function, giving each row a key stable across renders. */
  rowKey: keyof T | ((row: T) => RowKey);
  /** The column sorted and which way. Clicking a sortable heading asks for it with `onSortChange`; nothing is sorted here, so the rows come already in order. */
  sort?: DataSort | null;
  defaultSort?: DataSort | null;
  onSortChange?: (sort: DataSort) => void;
  /** A row is pressed: a click anywhere but its own controls, or Enter and Space on it. */
  onRowClick?: (row: T, event: MouseEvent<HTMLTableRowElement> | KeyboardEvent<HTMLTableRowElement>) => void;
  /** What opens under a row; with it, each row gets a toggle at its end. */
  renderDetail?: (row: T) => ReactNode;
  /** Which rows have a toggle; all by default. */
  canExpand?: (row: T) => boolean;
  expanded?: RowKey[];
  defaultExpanded?: RowKey[];
  onExpandedChange?: (keys: RowKey[]) => void;
  /** Rows with the same group, one after another, make a section under a heading. */
  groupBy?: (row: T) => RowKey;
  /** The section's heading; the group itself by default. */
  groupHeader?: (group: RowKey, rows: T[]) => ReactNode;
  /** Skeleton rows instead of the rows. */
  loading?: boolean;
  /** How many skeleton rows; 4 by default. */
  skeletonRows?: number;
  /** With no rows: the words, or an element of your own (an `<Empty>`). */
  empty?: ReactNode;
  /** A checkbox on every row, and a bar with the count and `bulkActions` while any is ticked. */
  selectable?: boolean | ((row: T) => boolean);
  selection?: RowKey[];
  defaultSelection?: RowKey[];
  onSelectionChange?: (keys: RowKey[]) => void;
  /** In the bar, before its clear button. */
  bulkActions?: ReactNode;
  /** The heading row stays in view; the table scrolls inside `height` (32rem). */
  sticky?: boolean;
  height?: string;
  /** The first column stays in view while a wide table scrolls sideways. */
  pin?: boolean;
  /** Each row a card once the table's box is narrower than 40rem. On by default. */
  stack?: boolean;
  /** Above the table: a search, filters, an add button. */
  toolbar?: ReactNode;
  wrapClassName?: string;
  wrapStyle?: CSSProperties;
  /** A class for every row, or one worked out from the row. */
  rowClassName?: string | ((row: T, index: number) => string | undefined);
}

function keyOf<T>(row: T, rowKey: DataTableProps<T>['rowKey']): RowKey {
  return typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as unknown as RowKey);
}

function textOf(node: ReactNode): string | undefined {
  return typeof node === 'string' || typeof node === 'number' ? String(node) : undefined;
}

/* What a press on a row means only when it is not on a control of the row's own. */
const CONTROLS = 'a[href], button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [contenteditable="true"], .ins-table-check, .ins-table-toggle';

function DataTableInner<T>(props: DataTableProps<T>, ref: Ref<HTMLTableElement>) {
  const {
    columns, rows, rowKey, sort, defaultSort = null, onSortChange, onRowClick, renderDetail, canExpand,
    expanded, defaultExpanded = [], onExpandedChange, groupBy, groupHeader, loading, skeletonRows = 4, empty,
    selectable, selection, defaultSelection = [], onSelectionChange, bulkActions, sticky, height, pin, stack = true,
    toolbar, wrapClassName, wrapStyle, rowClassName, className, id, ...rest
  } = props;
  const s = useStrings();
  const table = useRef<HTMLTableElement>(null);
  useImperativeHandle(ref, () => table.current!, []);
  const base = useInsId(id);
  const [sorted, setSorted] = useControllable<DataSort | null>(sort, defaultSort);
  const [open, setOpen] = useControllable<RowKey[]>(expanded, defaultExpanded, onExpandedChange);
  const [picked, setPicked] = useControllable<RowKey[]>(selection, defaultSelection, onSelectionChange);
  const last = useRef<number | null>(null);
  const all = useRef<HTMLInputElement>(null);

  /* The core sorts a table when its `.ins-sort` is pressed; this one is React's. */
  useInsEvent<{ el: Element }>('ins:sort', (_, e) => e.preventDefault(), (d) => d.el === table.current);

  const canSelect = (row: T) => (typeof selectable === 'function' ? selectable(row) : !!selectable);
  const selecting = !!selectable;
  const detail = !!renderDetail;
  const keys = rows.map((r) => keyOf(r, rowKey));
  const choosable = rows.filter(canSelect).map((r) => keyOf(r, rowKey));
  const pickedSet = new Set(picked);
  const count = choosable.filter((k) => pickedSet.has(k)).length;
  const width = columns.length + (selecting ? 1 : 0) + (detail ? 1 : 0);

  /* The header box: ticked, mixed or clear, as the rows are. */
  useIsoLayoutEffect(() => {
    if (all.current) all.current.indeterminate = count > 0 && count < choosable.length;
  });

  const ask = (col: DataColumn<T>) => {
    const next: DataSort = sorted && sorted.key === col.key ? { key: col.key, dir: sorted.dir === 'asc' ? 'desc' : 'asc' } : { key: col.key, dir: 'asc' };
    setSorted(next);
    onSortChange?.(next);
  };

  /* A box ticked or cleared; with Shift, every row from the last one pressed to this one goes the same way. */
  const tick = (index: number, on: boolean, range: boolean) => {
    const next = new Set(picked);
    const anchor = range && last.current !== null && last.current < rows.length ? last.current : index;
    for (let i = Math.min(anchor, index); i <= Math.max(anchor, index); i++) {
      if (!canSelect(rows[i])) continue;
      if (on) next.add(keys[i]);
      else next.delete(keys[i]);
    }
    last.current = index;
    setPicked(keys.filter((k) => next.has(k)).concat(picked.filter((k) => !keys.includes(k))));
  };

  const toggle = (key: RowKey) => setOpen(open.includes(key) ? open.filter((k) => k !== key) : [...open, key]);

  const pressRow = (row: T) => (e: MouseEvent<HTMLTableRowElement>) => {
    const ctl = (e.target as Element).closest?.(CONTROLS);
    if (ctl && e.currentTarget.contains(ctl)) return;
    onRowClick?.(row, e);
  };
  const keyRow = (row: T) => (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onRowClick?.(row, e);
  };

  const head = (
    <thead>
      <tr>
        {selecting && (
          <th className="ins-table-check" scope="col">
            <label className="ins-check">
              <input
                ref={all}
                type="checkbox"
                aria-label={s.selectAll}
                checked={choosable.length > 0 && count === choosable.length}
                disabled={!choosable.length || loading}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const on = e.target.checked;
                  setPicked(on ? Array.from(new Set([...picked, ...choosable])) : picked.filter((k) => !choosable.includes(k)));
                }}
              />
            </label>
          </th>
        )}
        {columns.map((c) => {
          const dir = c.sortable ? (sorted && sorted.key === c.key ? (sorted.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined;
          return (
            <th
              key={c.key}
              scope="col"
              aria-sort={dir}
              className={cx(c.numeric && 'ins-num', c.align && c.align !== 'start' && 'ins-text-' + c.align)}
              style={c.width ? { inlineSize: c.width } : undefined}
            >
              {c.sortable ? (
                <button type="button" className="ins-sort" onClick={() => ask(c)}>
                  {c.header}
                </button>
              ) : (
                c.header
              )}
            </th>
          );
        })}
        {detail && (
          <th className="ins-table-toggle" scope="col">
            <span className="ins-sr-only">{s.showDetails}</span>
          </th>
        )}
      </tr>
    </thead>
  );

  const cell = (c: DataColumn<T>, row: T, index: number) => {
    const made = c.generated?.(row, index);
    return (
      <td
        key={c.key}
        data-label={c.label ?? textOf(c.header)}
        className={cx(c.numeric && 'ins-num', c.align && c.align !== 'start' && 'ins-text-' + c.align, c.className)}
        data-ins-tone={c.tone?.(row, index) || undefined}
        data-ins-generated={generatedAttr(made)}
      >
        {made ? generatedMark(typeof made === 'string' ? made : s.generated, true) : null}
        {c.render ? c.render(row, index) : (row as Record<string, ReactNode>)[c.key]}
      </td>
    );
  };

  const line = (row: T, index: number) => {
    const key = keys[index];
    const on = pickedSet.has(key);
    const can = canSelect(row);
    const opens = detail && (!canExpand || canExpand(row));
    const isOpen = opens && open.includes(key);
    const detailId = `${base}-d-${String(key).replace(/[^A-Za-z0-9_-]/g, '_')}`;
    const own = typeof rowClassName === 'function' ? rowClassName(row, index) : rowClassName;
    const out = [
      <tr
        key={key}
        className={cx(onRowClick && 'is-clickable', isOpen && 'is-expanded', own)}
        aria-selected={selecting && on ? true : undefined}
        tabIndex={onRowClick ? 0 : undefined}
        onClick={onRowClick ? pressRow(row) : undefined}
        onKeyDown={onRowClick ? keyRow(row) : undefined}
      >
        {selecting && (
          <td className="ins-table-check">
            {can && (
              <label className="ins-check">
                <input
                  type="checkbox"
                  aria-label={s.selectRow}
                  checked={on}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => tick(index, e.target.checked, !!(e.nativeEvent as globalThis.MouseEvent).shiftKey)}
                />
              </label>
            )}
          </td>
        )}
        {columns.map((c) => cell(c, row, index))}
        {detail && (
          <td className="ins-table-toggle">
            {opens && (
              <button
                type="button"
                className="ins-table-expand"
                aria-expanded={isOpen}
                aria-controls={isOpen ? detailId : undefined}
                aria-label={s.showDetails}
                onClick={() => toggle(key)}
              />
            )}
          </td>
        )}
      </tr>
    ];
    if (isOpen) {
      out.push(
        <tr key={key + ':detail'} id={detailId} className="ins-table-detail">
          <td colSpan={width}>{renderDetail!(row)}</td>
        </tr>
      );
    }
    return out;
  };

  let bodies: ReactNode;
  if (loading) {
    bodies = (
      <tbody>
        {Array.from({ length: skeletonRows }, (_, i) => (
          <tr key={i} className="ins-table-skel" aria-hidden="true">
            {selecting && <td className="ins-table-check" />}
            {columns.map((c) => (
              <td key={c.key}>
                <span className="ins-skel ins-skel--text" />
              </td>
            ))}
            {detail && <td className="ins-table-toggle" />}
          </tr>
        ))}
      </tbody>
    );
  } else if (!rows.length) {
    bodies = (
      <tbody>
        <tr>
          <td colSpan={width}>{isValidElement(empty) ? empty : <Empty title={empty ?? s.noData} />}</td>
        </tr>
      </tbody>
    );
  } else if (groupBy) {
    const groups: Array<{ group: RowKey; at: number[] }> = [];
    rows.forEach((r, i) => {
      const g = groupBy(r);
      const tail = groups[groups.length - 1];
      if (tail && tail.group === g) tail.at.push(i);
      else groups.push({ group: g, at: [i] });
    });
    bodies = groups.map(({ group, at }, gi) => (
      <tbody key={String(group) + ':' + gi}>
        <tr className="ins-table-group">
          <th scope="rowgroup" colSpan={width}>
            {groupHeader ? groupHeader(group, at.map((i) => rows[i])) : group}
          </th>
        </tr>
        {at.map((i) => line(rows[i], i))}
      </tbody>
    ));
  } else {
    bodies = <tbody>{rows.map((r, i) => line(r, i))}</tbody>;
  }

  return (
    <>
      {toolbar != null && <div className="ins-toolbar ins-mb-3">{toolbar}</div>}
      <div
        className={cx('ins-table-wrap', sticky && 'ins-table-wrap--sticky', pin && 'ins-table-wrap--pin', stack && 'ins-table-wrap--stack', wrapClassName)}
        style={height ? ({ ...wrapStyle, '--ins-height': height } as CSSProperties) : wrapStyle}
      >
        <table ref={table} id={id} className={cx('ins-table', className)} aria-busy={loading || undefined} {...rest}>
          {head}
          {bodies}
        </table>
      </div>
      {selecting && count > 0 && (
        <div className="ins-bulkbar">
          <span className="ins-bulkbar-count" aria-live="polite">
            {s.selectedCount(count)}
          </span>
          {bulkActions}
          <button type="button" className="ins-btn ins-btn--bare ins-btn--sm" onClick={() => setPicked(picked.filter((k) => !choosable.includes(k)))}>
            {s.clearSelection}
          </button>
        </div>
      )}
    </>
  );
}

/** A table drawn from `columns` and `rows`: server-side sort, row presses, rows that open in place, sections, skeleton rows, an empty state, a selection with its bar, a sticky head, a pinned first column, and cards on a narrow screen. */
export const DataTable = forwardRef(DataTableInner) as <T>(props: DataTableProps<T> & { ref?: Ref<HTMLTableElement> }) => ReactElement;
