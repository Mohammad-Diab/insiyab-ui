'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactElement, type ReactNode, type Ref } from 'react';
import { core } from './core.js';
import { useStrings } from './provider.js';
import { cx, useEnhance, useInsEvent, useLatest } from './util.js';

/* The sortable plugin's list. The plugin does the dragging, the keys, the scrolling and the words read out; the order is React's. Each move the plugin asks for (`ins:sortable`) is told no and handed to `onReorder` instead, so the list moves when `items` says it has, and glides back if it never does. Needs insiyab-sortable.js (and its stylesheet) on the page. */

export interface SortableMove<T> {
  item: T;
  from: number;
  to: number;
  /** Moved from the keyboard, one place at a time. */
  keyboard: boolean;
}

export interface SortableItemState {
  index: number;
  /** The grip, with `handle`: put it where it goes in the item. `null` for a fixed item. */
  handle: ReactElement | null;
  /** The item cannot be picked up. */
  fixed: boolean;
}

export interface SortableListProps<T> extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange'> {
  items: T[];
  /** A key stable across renders: a field of the item, or a function. */
  itemKey: keyof T | ((item: T) => string | number);
  renderItem: (item: T, state: SortableItemState) => ReactNode;
  /** The items in their new order, and the move that made it. */
  onReorder: (items: T[], move: SortableMove<T>) => void;
  /** Items that cannot be picked up; the others pass them. */
  isFixed?: (item: T) => boolean;
  /** Each item moves by a grip, handed to `renderItem` to place; otherwise by the whole item. */
  handle?: boolean;
  /** The grip's name; «اسحب لإعادة الترتيب» by default. */
  handleLabel?: string;
  /** How an item is named when a move is read out; its text by default. */
  itemLabel?: (item: T) => string;
  /** A row, running the way the page reads, instead of a column. */
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
  /** The list's name for a screen reader. */
  label?: string;
  as?: 'ul' | 'ol' | 'div';
  itemClassName?: string | ((item: T, index: number) => string | undefined);
}

function keyOf<T>(item: T, itemKey: SortableListProps<T>['itemKey']): string | number {
  return typeof itemKey === 'function' ? itemKey(item) : (item[itemKey] as unknown as string | number);
}

function SortableListInner<T>(props: SortableListProps<T>, ref: Ref<HTMLElement>) {
  const { items, itemKey, renderItem, onReorder, isFixed, handle, handleLabel, itemLabel, orientation, disabled, label, as: Tag = 'ul', itemClassName, className, ...rest } = props;
  const s = useStrings();
  const el = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  const latest = useLatest({ items, onReorder });
  /* The trigger goes on after mount, so a server-rendered list hydrates as it was drawn. */
  useEnhance(el, { 'data-ins-sortable': orientation === 'horizontal' ? 'x' : '' }, { onUpdate: (node) => core()?.sortable?.(node) });
  useInsEvent<{ el: Element; from: number; to: number; keyboard: boolean }>(
    'ins:sortable',
    (d, e) => {
      e.preventDefault();
      const { items: list, onReorder: report } = latest.current;
      if (d.from < 0 || d.from >= list.length) return;
      const next = list.slice();
      const [moved] = next.splice(d.from, 1);
      next.splice(Math.max(0, Math.min(next.length, d.to)), 0, moved);
      report(next, { item: moved, from: d.from, to: d.to, keyboard: d.keyboard });
    },
    (d) => d.el === el.current
  );
  const Item = Tag === 'div' ? 'div' : 'li';
  return (
    <Tag
      ref={el as never}
      className={cx('ins-sortable', className)}
      aria-label={label}
      aria-disabled={disabled || undefined}
      {...rest}
    >
      {items.map((item, index) => {
        const fixed = !!isFixed?.(item);
        const grip = handle && !fixed ? <button type="button" className="ins-sortable-handle" aria-label={handleLabel ?? s.reorder} /> : null;
        const own = typeof itemClassName === 'function' ? itemClassName(item, index) : itemClassName;
        return (
          <Item
            key={keyOf(item, itemKey)}
            className={own}
            data-ins-sortable-fixed={fixed ? '' : undefined}
            data-ins-sortable-label={itemLabel?.(item)}
          >
            {renderItem(item, { index, handle: grip, fixed })}
          </Item>
        );
      })}
    </Tag>
  );
}

/** A list put in order by dragging (mouse, finger, pen) or from the keys, with each step read out; `items` and `onReorder` keep the order. */
export const SortableList = forwardRef(SortableListInner) as <T>(props: SortableListProps<T> & { ref?: Ref<HTMLElement> }) => ReactElement;
