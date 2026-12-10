'use client';
import { forwardRef, useImperativeHandle, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { core, type Tone } from './core.js';
import { drawLink, useInsiyab, useStrings, type LinkAs } from './provider.js';
import { cx, newDot, useIsoLayoutEffect } from './util.js';

/* The attributes the core already listens for, as props. They render exactly the
   attribute the plain-HTML docs show, so the behaviour is the core's own. */
export interface ActionProps {
  /** A tooltip: `true` reads the `aria-label`, a string is its own text. */
  tip?: boolean | string;
  tipSide?: 'top' | 'bottom' | 'start' | 'end';
  /** Ask first. On a yes the click goes ahead as if nothing had asked. */
  confirm?: string;
  confirmOk?: string;
  confirmTone?: 'danger';
  /** A toast when pressed. */
  toast?: string;
  toastTone?: Tone;
  /** Close what the control sits in (`true`), or the element a selector names. */
  dismiss?: boolean | string;
}

export function actionAttrs(p: ActionProps): Record<string, string | undefined> {
  const flag = (v: boolean | string | undefined) => (v === true ? '' : v === false ? undefined : v);
  return {
    'data-ins-tip': flag(p.tip),
    'data-ins-tip-side': p.tipSide,
    'data-ins-confirm': p.confirm,
    'data-ins-confirm-ok': p.confirmOk,
    'data-ins-confirm-tone': p.confirmTone,
    'data-ins-toast': p.toast,
    'data-ins-tone': p.toast ? p.toastTone : undefined,
    'data-ins-dismiss': flag(p.dismiss)
  };
}

export function splitAction<T extends ActionProps>(props: T): [ActionProps, Omit<T, keyof ActionProps>] {
  const { tip, tipSide, confirm, confirmOk, confirmTone, toast, toastTone, dismiss, ...rest } = props;
  return [{ tip, tipSide, confirm, confirmOk, confirmTone, toast, toastTone, dismiss }, rest];
}

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'ghost-danger'
  | 'ghost-success'
  | 'ghost-warning'
  | 'ghost-info'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'bare';

export interface ButtonLook {
  variant?: ButtonVariant;
  size?: 'sm' | 'lg';
  /** A square button holding only an icon. Give it an `aria-label`. */
  iconOnly?: boolean;
  /** As wide as its container. */
  full?: boolean;
  /** Rise under the pointer. */
  lift?: boolean;
}

export function buttonClass(p: ButtonLook, ...more: Array<string | undefined | false>): string | undefined {
  return cx(
    'ins-btn',
    p.variant && 'ins-btn--' + p.variant,
    p.size && 'ins-btn--' + p.size,
    p.iconOnly && 'ins-btn--icon',
    p.full && 'ins-btn--full',
    p.lift && 'ins-btn--lift',
    ...more
  );
}

export interface ButtonProps extends ButtonLook, ActionProps, LinkAs, ButtonHTMLAttributes<HTMLButtonElement> {
  /** A link that looks like a button; with the provider's `renderLink`, or `as`, a router's. */
  href?: string;
  target?: string;
  rel?: string;
  /** A spinner in front, and the button disabled until it is done. */
  loading?: boolean;
  /** Busy, the core's way: the leading icon (or the words) turns into a spinner, the size holds, `aria-disabled` is set and presses are dropped. Set once mounted. */
  busy?: boolean;
  /** A busy button that still takes a press: a Stop button. */
  busyPress?: boolean;
  /** A round button floating at the screen's foot, above a bottom nav. Give it an `aria-label` when it has no words. */
  fab?: boolean;
  /** With `fab`: a pill with the icon and words. */
  extended?: boolean;
  /** The new-item dot on the top end corner. Say "new" in the button's name too: the dot is silent. */
  dot?: boolean;
  /** Opens this picture in the picture plugin's viewer. `true` on a link takes its `href`. */
  picture?: string | true;
  /** The viewer's title; a thumbnail `img`'s `alt` inside the button otherwise. */
  pictureTitle?: string;
  /** The viewer fills the window. */
  pictureFill?: boolean;
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(props, ref) {
  const [action, own] = splitAction(props);
  const { variant, size, iconOnly, full, lift, fab, extended, loading, busy, busyPress, dot, picture, pictureTitle, pictureFill, href, as, className, children, disabled, ...rest } = own;
  const settings = useInsiyab();
  const el = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLButtonElement | HTMLAnchorElement, []);
  /* Busy is set once mounted, so the spinner the core adds is never in the server's HTML. */
  useIsoLayoutEffect(() => {
    const node = el.current;
    if (!node || (busy === undefined && !node.hasAttribute('aria-busy'))) return;
    const api = core();
    if (api?.busy) api.busy(node, !!busy);
    else if (busy) node.setAttribute('aria-busy', 'true');
    else node.removeAttribute('aria-busy');
  }, [busy]);
  const cls = buttonClass({ variant, size, iconOnly, full, lift }, fab && 'ins-btn--fab', fab && extended && 'ins-btn--extended', className);
  const marks = {
    'data-ins-busy-press': busyPress ? '' : undefined,
    'data-ins-dot': dot ? '' : undefined,
    'data-ins-picture': picture === true ? '' : picture,
    'data-ins-picture-title': picture !== undefined ? pictureTitle : undefined,
    'data-ins-picture-fill': picture !== undefined && pictureFill ? '' : undefined
  };
  const inner = (
    <>
      {loading && <span className="ins-spinner ins-spinner--sm" aria-hidden="true" />}
      {children}
      {newDot(dot)}
    </>
  );
  if (href != null || as) {
    /* A picture link is a plain <a> the plugin opens, not a router's link that would navigate first. */
    return drawLink(picture !== undefined && !as ? { ...settings, renderLink: undefined } : settings, as, {
      ref: el,
      className: cls,
      href,
      'aria-disabled': disabled || undefined,
      ...actionAttrs(action),
      ...marks,
      ...(rest as HTMLAttributes<HTMLAnchorElement>),
      children: inner
    });
  }
  return (
    <button ref={el as never} className={cls} disabled={disabled || loading} {...actionAttrs(action)} {...marks} {...rest}>
      {inner}
    </button>
  );
});

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  size?: 'sm';
  /** Names the group for a screen reader; the group gets `role="group"` with it. */
  label?: string;
}
export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup({ size, label, className, ...rest }, ref) {
  return (
    <div
      ref={ref}
      className={cx('ins-btn-group', size && 'ins-btn-group--' + size, className)}
      role={label ? 'group' : undefined}
      aria-label={label}
      {...rest}
    />
  );
});

export interface CloseButtonProps extends ActionProps, ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm';
  /** No circle behind the cross. */
  bare?: boolean;
  /** Its name for a screen reader. */
  label?: string;
}
export const CloseButton = forwardRef<HTMLButtonElement, CloseButtonProps>(function CloseButton(props, ref) {
  const [action, own] = splitAction(props);
  const s = useStrings();
  const { size, bare, label = s.close, className, ...rest } = own;
  return (
    <button
      ref={ref}
      className={cx('ins-close', size && 'ins-close--' + size, bare && 'ins-close--bare', className)}
      aria-label={label}
      {...actionAttrs(action)}
      {...rest}
    />
  );
});

/* An icon from the page's own sprite: `<Icon name="i-check" />` is
   `<svg class="ico"><use href="#i-check"/></svg>`. Insiyab ships no icons; this is
   the shape the docs use, for pages that keep a sprite. */
export interface IconProps extends HTMLAttributes<SVGSVGElement> {
  name: string;
  children?: ReactNode;
}
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon({ name, className, ...rest }, ref) {
  return (
    <svg ref={ref} className={cx('ico', className)} aria-hidden="true" {...rest}>
      <use href={name.charAt(0) === '#' ? name : '#' + name} />
    </svg>
  );
});
