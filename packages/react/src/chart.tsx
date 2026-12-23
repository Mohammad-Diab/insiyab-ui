'use client';
import { forwardRef, useImperativeHandle, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { core, type ChartWhere } from './core.js';
import { cx, useIsoLayoutEffect, useLatest, useWhenGone } from './util.js';

/* The chart plugin, from data. The plugin draws the whole picture (the plot, the legend, the tooltip and the hidden table a screen reader reads), so nothing inside the figure is React's but its caption: the data is handed over with `Insiyab.chart(el, data)` once mounted and again whenever it changes, and the figure is let go when it leaves. Needs insiyab-chart.js (and its stylesheet). */

export interface ChartSeries {
  name: string;
  values: number[];
}

export interface ChartProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  type?: 'bar' | 'hbar' | 'histogram' | 'line' | 'area' | 'donut' | 'spark' | 'radar' | 'scatter' | 'heatmap';
  /** The categories: a bar's group, a point on the line, a slice, a radar's spoke. */
  labels: string[];
  series: ChartSeries[];
  /** Writes a value: `(v, where) => …` for the axes, the tooltip, the legend, a donut's centre and the screen reader's words. Return nothing to keep the built-in format. */
  format?: (value: number, where: ChartWhere) => string | null | undefined;
  /** Values as money in this currency, `USD`, `SYP`; compact on the axes. */
  currency?: string;
  /** Bars stacked rather than side by side. */
  stack?: boolean;
  /** A radar's scale (its outer ring and centre), or a heatmap's two ends. */
  max?: number;
  min?: number;
  /** A scatter's reference line: `diagonal` (the two values equal, both axes on one scale), or a value on the up axis. */
  refLine?: 'diagonal' | number;
  /** The plot's height: `240` (pixels) or `15rem`. */
  height?: number | string;
  /** The series' colours, in order, in place of the brand and the tones. Six at most. */
  colors?: string[];
  /** Under the chart. */
  caption?: ReactNode;
  /** A donut's centre, in place of its total, and the line under it. */
  center?: string;
  centerLabel?: string;
}

export const Chart = forwardRef<HTMLElement, ChartProps>(function Chart(
  { type = 'bar', labels, series, format, currency, stack, max, min, refLine, height, colors, caption, center, centerLabel, className, style, ...rest },
  ref
) {
  const el = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  const fmt = useLatest(format);
  const key = JSON.stringify([type, labels, series, currency ?? null, !!stack, max ?? null, min ?? null, refLine ?? null, !!format, center ?? null, centerLabel ?? null]);
  useIsoLayoutEffect(() => {
    const fig = el.current, api = core();
    if (!fig || !api?.chart) return;
    api.chart(fig, {
      type,
      labels,
      series,
      currency: currency ?? null,
      stack: !!stack,
      max,
      min,
      ref: refLine,
      format: format ? (v, where) => fmt.current?.(v, where) : null
    });
  }, [key]);
  useWhenGone(el, (fig) => core()?.chart?.release(fig));
  const own: Record<string, string> = {};
  if (height !== undefined) own['--ins-chart-h'] = typeof height === 'number' ? height + 'px' : height;
  colors?.slice(0, 6).forEach((c, i) => (own['--ins-chart-' + (i + 1)] = c));
  return (
    <figure
      ref={el}
      className={cx('ins-chart', className)}
      style={{ ...own, ...style } as CSSProperties}
      data-ins-center={center}
      data-ins-center-label={centerLabel}
      {...rest}
    >
      {caption != null && <figcaption>{caption}</figcaption>}
    </figure>
  );
});
