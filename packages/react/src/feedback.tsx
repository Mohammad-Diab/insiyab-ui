'use client';
import { forwardRef, useImperativeHandle, useRef, type CSSProperties, type ElementType, type HTMLAttributes, type MeterHTMLAttributes, type ProgressHTMLAttributes, type ReactNode } from 'react';
import { CloseButton } from './buttons.js';
import { useStrings } from './provider.js';
import { core, type Tone } from './core.js';
import { cx, useInsEvent, useIsoLayoutEffect } from './util.js';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: Tone;
  icon?: ReactNode;
  /** A close button. The core hides the alert (`hidden`); clear it to bring the alert back. */
  dismissible?: boolean;
  closeLabel?: string;
  onDismiss?: () => void;
}
/* The notched alert. */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert({ tone, icon, dismissible, closeLabel, onDismiss, className, children, ...rest }, ref) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  useInsEvent<{ target: Element }>('ins:dismiss', onDismiss && (() => onDismiss()), (d) => d.target === el.current);
  return (
    <div ref={el} className={cx('ins-alert', tone && 'ins-alert--' + tone, className)} {...rest}>
      {icon != null && <span className="ins-alert-ico">{icon}</span>}
      <div className="ins-alert-msg">
        <span className="ins-alert-text">{children}</span>
        {dismissible && <CloseButton size="sm" bare dismiss label={closeLabel} />}
      </div>
    </div>
  );
});

export interface EmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: ReactNode;
  title: ReactNode;
  hint?: ReactNode;
  /** Under the text: the buttons that fill the space. */
  children?: ReactNode;
}
/* An empty state: nothing here yet, and what to do about it. */
export const Empty = forwardRef<HTMLDivElement, EmptyProps>(function Empty({ icon, title, hint, className, children, ...rest }, ref) {
  return (
    <div ref={ref} className={cx('ins-empty', className)} {...rest}>
      {icon != null && <span className="ins-empty-ico">{icon}</span>}
      <span className="ins-empty-title">{title}</span>
      {hint != null && <span className="ins-empty-hint">{hint}</span>}
      {children}
    </div>
  );
});

export interface ProgressProps extends Omit<ProgressHTMLAttributes<HTMLProgressElement>, 'value'> {
  /** Leave it out for the moving "working on it" bar. */
  value?: number;
  tone?: 'ok' | 'warn' | 'bad';
  size?: 'sm' | 'lg';
}
/* The native <progress>, which a screen reader already understands. */
export const Progress = forwardRef<HTMLProgressElement, ProgressProps>(function Progress({ value, max = 100, tone, size, className, children, ...rest }, ref) {
  const pct = value === undefined ? null : Math.round((value / Number(max)) * 100) + '%';
  return (
    <progress ref={ref} className={cx('ins-progress', size && 'ins-progress--' + size, tone && 'ins-progress--' + tone, className)} value={value} max={max} {...rest}>
      {children ?? pct}
    </progress>
  );
});

export interface RingProps extends HTMLAttributes<HTMLDivElement> {
  /** 0 to 100. */
  value: number;
  /** What it measures, for a screen reader. */
  label: string;
  size?: 'lg';
}
export const Ring = forwardRef<HTMLDivElement, RingProps>(function Ring({ value, label, size, className, style, children, ...rest }, ref) {
  return (
    <div
      ref={ref}
      className={cx('ins-ring', size && 'ins-ring--' + size, className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{ '--ins-value': value, ...style } as CSSProperties}
      suppressHydrationWarning
      {...rest}
    >
      {children ?? value + '%'}
    </div>
  );
});

export interface ProgressIconProps extends HTMLAttributes<HTMLSpanElement> {
  /** Work running: the icon shrinks inside a thin ring that keeps turning. */
  busy?: boolean;
  /** How much is done, 0 to 100; left out, a short arc turns. */
  value?: number;
  /** Read out as a progress bar while busy. Leave it out inside a button, and say the state in the button's name. */
  label?: string;
  /** The icon's size: `32` (pixels) or `2rem`; 24px by default. */
  size?: number | string;
}
/* An icon with work running for it. The core may rewrite the same style before hydration, so React is told not to mind. */
export const ProgressIcon = forwardRef<HTMLSpanElement, ProgressIconProps>(function ProgressIcon({ busy, value, label, size, className, style, ...rest }, ref) {
  const on = !!busy;
  const known = on && value !== undefined;
  const alone = on && !!label;
  const own: Record<string, string | number> = {};
  if (known) own['--ins-value'] = Math.max(0, Math.min(100, value!));
  if (size !== undefined) own['--ins-size'] = typeof size === 'number' ? size + 'px' : size;
  return (
    <span
      ref={ref}
      className={cx('ins-progress-icon', className)}
      role={alone ? 'progressbar' : undefined}
      aria-label={alone ? label : undefined}
      aria-busy={on || undefined}
      aria-valuenow={known ? value : undefined}
      aria-valuemin={known && alone ? 0 : undefined}
      aria-valuemax={known && alone ? 100 : undefined}
      style={{ ...own, ...style } as CSSProperties}
      suppressHydrationWarning
      {...rest}
    />
  );
});

export interface MeterPart {
  /** Its share of the bar. 0 keeps it in the legend with no piece. */
  value: number;
  label: ReactNode;
  /** The figure after the label, as it should read: `25 GB`. */
  figure?: ReactNode;
  tone?: 'ok' | 'info' | 'warn' | 'bad' | 'brand' | 'mute';
  /** Out of both the bar and the legend. */
  hidden?: boolean;
  /** Stable across renders; its place by default. */
  key?: string | number;
}
export interface MeterProps extends HTMLAttributes<HTMLDivElement> {
  parts: MeterPart[];
  /** What it measures, for a screen reader. */
  label: string;
  /** The whole: what the parts leave of it is the bar's empty end. */
  max?: number;
  size?: 'lg';
}
/* The bar is the core's: React leaves its box empty and opaque, and the core draws the pieces from the legend, again whenever it changes. */
const OPAQUE = { __html: '' };
export const Meter = forwardRef<HTMLDivElement, MeterProps>(function Meter({ parts, label, max, size, className, ...rest }, ref) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  useIsoLayoutEffect(() => {
    if (el.current) core()?.init(el.current);
  }, []);
  return (
    <div ref={el} className={cx('ins-meter', size && 'ins-meter--' + size, className)} data-ins-max={max} role="group" aria-label={label} {...rest}>
      <div className="ins-meter-bar" aria-hidden="true" dangerouslySetInnerHTML={OPAQUE} suppressHydrationWarning />
      <ul className="ins-meter-legend">
        {parts.map((p, i) => (
          <li key={p.key ?? i} className={cx('ins-meter-part', p.tone && 'ins-meter-part--' + p.tone)} data-ins-value={p.value} hidden={p.hidden || undefined}>
            {p.label}
            {p.figure != null && (
              <>
                {' '}
                <span className="ins-meter-figure">{p.figure}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
});

export interface GaugeProps extends MeterHTMLAttributes<HTMLMeterElement> {
  size?: 'sm' | 'lg';
}
/* The native `<meter>`: a value in a known range, toned by the browser's own judgement when `low`, `high` and `optimum` are given. */
export const Gauge = forwardRef<HTMLMeterElement, GaugeProps>(function Gauge({ size, className, ...rest }, ref) {
  return <meter ref={ref} className={cx('ins-gauge', size && 'ins-gauge--' + size, className)} {...rest} />;
});

export interface SkeletonProps extends HTMLAttributes<HTMLElement> {
  shape?: 'text' | 'title' | 'circle' | 'block';
  /** A block of its own, for a line inside inline content (`ins-block`). */
  block?: boolean;
  as?: ElementType;
}
export const Skeleton = forwardRef<HTMLElement, SkeletonProps>(function Skeleton({ shape, block, as: Tag = 'span', className, ...rest }, ref) {
  return <Tag ref={ref} className={cx('ins-skel', shape && 'ins-skel--' + shape, block && 'ins-block', className)} {...rest} />;
});

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: 'sm';
  /** Read out as a status. Leave it out for a spinner beside text that says the same. */
  label?: string;
}
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner({ size, label, className, ...rest }, ref) {
  return (
    <span
      ref={ref}
      className={cx('ins-spinner', size && 'ins-spinner--' + size, className)}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    />
  );
});

export interface LoadingProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
}
/* A panel's worth of waiting: a spinner in the middle of the space. */
export const Loading = forwardRef<HTMLDivElement, LoadingProps>(function Loading({ label, className, ...rest }, ref) {
  const s = useStrings();
  return (
    <div ref={ref} className={cx('ins-loading', className)} {...rest}>
      <Spinner label={label ?? s.loading} />
    </div>
  );
});
