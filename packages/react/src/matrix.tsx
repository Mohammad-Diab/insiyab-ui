'use client';
import { forwardRef, useState, type ReactNode, type TableHTMLAttributes } from 'react';
import { useStrings } from './provider.js';
import { cx, useInsId } from './util.js';

/* A choice matrix from data. React draws the core's part too (each radio's name, the suggestion's tag, the overridden row), so a server-rendered matrix and the built one are the same. */

export interface MatrixColumn {
  /** The answer's value, sent under the row's name. */
  value: string;
  /** The column's heading; each radio is named by its row and this. */
  label: string;
  /** With `cards`: the figure in the card's corner. */
  points?: ReactNode;
}

export interface MatrixRow {
  /** The radios' name, and the row's key in `value`. */
  name: string;
  label: string;
  /** With `cards`: each card's words, by the column's value. */
  cells?: Record<string, ReactNode>;
  /** The suggested answer's value: a dashed rim and a tag, still there when another is chosen. */
  suggested?: string;
  /** The tag's word; «مقترح» by default. */
  suggestedLabel?: string;
}

export interface MatrixChoice {
  row: string;
  value: string;
  suggested: string | null;
  /** The answer differs from the suggestion: the row is `.is-overridden`. */
  overridden: boolean;
}

export interface MatrixProps extends Omit<TableHTMLAttributes<HTMLTableElement>, 'defaultValue' | 'onChange'> {
  rows: MatrixRow[];
  columns: MatrixColumn[];
  /** Each cell a card around its radio, its points and its words. */
  cards?: boolean;
  /** Each row's answer, by the row's name. */
  value?: Record<string, string>;
  defaultValue?: Record<string, string>;
  onValueChange?: (value: Record<string, string>, choice: MatrixChoice) => void;
  /** Every row must be answered before the form is sent. */
  required?: boolean;
  disabled?: boolean;
  /** The scrolling wrap around it; on by default. */
  wrap?: boolean;
  wrapClassName?: string;
}

export const Matrix = forwardRef<HTMLTableElement, MatrixProps>(function Matrix(
  { rows, columns, cards, value, defaultValue, onValueChange, required, disabled, wrap = true, wrapClassName, className, ...rest },
  ref
) {
  const s = useStrings();
  const base = useInsId();
  const [own, setOwn] = useState<Record<string, string>>(defaultValue ?? {});
  const current = value ?? own;
  const choose = (row: MatrixRow, v: string) => {
    const next = { ...current, [row.name]: v };
    if (value === undefined) setOwn(next);
    onValueChange?.(next, { row: row.name, value: v, suggested: row.suggested ?? null, overridden: row.suggested !== undefined && v !== row.suggested });
  };
  const table = (
    <table ref={ref} className={cx('ins-matrix', cards && 'ins-matrix--cards', className)} {...rest}>
      <thead>
        <tr>
          <th />
          {columns.map((c) => (
            <th key={c.value}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => {
          const chosen = current[row.name];
          const answered = columns.some((c) => c.value === chosen);
          const over = row.suggested !== undefined && answered && chosen !== row.suggested;
          const tagId = `${base}-tag-${r}`;
          return (
            <tr key={row.name} className={over ? 'is-overridden' : undefined}>
              <th scope="row">{row.label}</th>
              {columns.map((c) => {
                const sug = row.suggested === c.value;
                const tag = sug ? (
                  <span className="ins-matrix-tag" id={tagId}>
                    {row.suggestedLabel || s.suggested}
                  </span>
                ) : null;
                const input = (
                  <input
                    type="radio"
                    name={row.name}
                    value={c.value}
                    checked={chosen === c.value}
                    onChange={() => choose(row, c.value)}
                    required={required}
                    disabled={disabled}
                    aria-label={cards ? undefined : row.label + ': ' + c.label}
                    data-ins-suggested={sug ? (row.suggestedLabel ?? '') : undefined}
                    aria-describedby={sug ? tagId : undefined}
                  />
                );
                return (
                  <td key={c.value}>
                    {cards ? (
                      <label className="ins-matrix-cell">
                        {input}
                        {c.points != null && <span className="ins-matrix-points">{c.points}</span>}
                        {tag}
                        {row.cells?.[c.value]}
                      </label>
                    ) : (
                      <>
                        <label className="ins-check">{input}</label>
                        {tag}
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  return wrap ? <div className={cx('ins-table-wrap', wrapClassName)}>{table}</div> : table;
});
