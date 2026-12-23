'use client';
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { core, type ThemeMode } from './core.js';
import { drawLink, useInsiyab, useStrings, type LinkAs } from './provider.js';
import { cx, newDot, useInsEvent, useIsoLayoutEffect } from './util.js';

/* The application shell: a glass sidebar, and a transparent top bar of islands
   that frosts once the page scrolls under it. Below 900px the sidebar is a drawer. */

export interface ShellProps extends HTMLAttributes<HTMLDivElement> {
  /** A `<Sidebar>`. */
  sidebar?: ReactNode;
  /** A `<Topbar>`. */
  topbar?: ReactNode;
  contentClassName?: string;
}
export const Shell = forwardRef<HTMLDivElement, ShellProps>(function Shell({ sidebar, topbar, contentClassName, className, children, ...rest }, ref) {
  return (
    <div ref={ref} className={cx('ins-shell', className)} {...rest}>
      {sidebar}
      {sidebar != null && <div className="ins-shell-scrim" />}
      <div className="ins-shell-main">
        {topbar}
        <main className={cx('ins-shell-content', contentClassName)}>{children}</main>
      </div>
    </div>
  );
});

export interface SidebarProps extends HTMLAttributes<HTMLElement> {
  label?: string;
  /** A `<SidebarBrand>` at the top. */
  brand?: ReactNode;
  /** Held at the bottom (`.ins-shell-bottom`). */
  bottom?: ReactNode;
  /** A filter field over the links (`data-ins-filter`); a string is its placeholder. */
  filter?: boolean | string;
}
/* The id is the drawer's `:target` below 900px, so it works with no script; it is
   `nav` unless given. */
export const Sidebar = forwardRef<HTMLElement, SidebarProps>(function Sidebar({ label, brand, bottom, filter, id = 'nav', className, children, ...rest }, ref) {
  return (
    <aside ref={ref} className={cx('ins-shell-side', className)} id={id} aria-label={label} data-ins-filter={filter === true ? '' : filter || undefined} {...rest}>
      {brand}
      {children}
      {bottom != null && <div className="ins-shell-bottom">{bottom}</div>}
    </aside>
  );
});

export interface SidebarBrandProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** The letters in the brand mark. */
  mark?: ReactNode;
  name: ReactNode;
  /** A second line under the name. */
  sub?: ReactNode;
  /** A long name on up to two balanced lines, a step smaller, instead of cut short. */
  wrap?: boolean;
}
export const SidebarBrand = forwardRef<HTMLAnchorElement, SidebarBrandProps>(function SidebarBrand({ mark, name, sub, wrap, className, ...rest }, ref) {
  return (
    <a ref={ref} className={cx('ins-shell-brand', wrap && 'ins-shell-brand--wrap', className)} {...rest}>
      {mark != null && <span className="ins-shell-mark">{mark}</span>}
      <span className="ins-shell-brand-text">
        <span className="ins-shell-brand-name">{name}</span>
        {sub != null && <span className="ins-shell-brand-role">{sub}</span>}
      </span>
    </a>
  );
});

export interface SidebarGroupProps {
  /** The heading over the links that follow it. */
  label: ReactNode;
  children?: ReactNode;
}
export function SidebarGroup({ label, children }: SidebarGroupProps) {
  return (
    <>
      <div className="ins-shell-group">{label}</div>
      {children}
    </>
  );
}

export interface SidebarLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement>, LinkAs {
  icon?: ReactNode;
  /** The page being shown. When it moves to another link, the marker flies there. Left out, a router's `NavLink` (as `as`) decides, by its `aria-current`. */
  current?: boolean;
  /** A count at the end (`.ins-shell-link-badge`). */
  badge?: ReactNode;
  /** More words the sidebar filter finds it by (`data-keywords`). */
  keywords?: string;
  /** The new-item dot on the top end corner. Say "new" in its name too: the dot is silent. */
  dot?: boolean;
}
/* Each sidebar's last current link, so a router's link that becomes current flies the marker from it even after the router has already redrawn the old one's class. */
const lastCurrent = new WeakMap<Element, Element>();

/* The selected link is drawn from the first render; after that the core owns the selection, so a `current` that moves is handed to `Insiyab.sidebarSelect`, which flies the marker from the old link to the new one as the Windows navigation pane's does. A router's `NavLink` given as `as` says which link is current with its own `aria-current`, so with no `current` that is watched instead. */
export const SidebarLink = forwardRef<HTMLAnchorElement, SidebarLinkProps>(function SidebarLink({ icon, current, badge, keywords, dot, as, className, children, ...rest }, ref) {
  const settings = useInsiyab();
  const el = useRef<HTMLAnchorElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  const [first] = useState(!!current);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (current && el.current) core()?.sidebarSelect(el.current);
  }, [current]);
  useIsoLayoutEffect(() => {
    const a = el.current;
    if (!a || current !== undefined) return;
    const side = a.closest('.ins-shell-side');
    const take = (fly: boolean) => {
      if (a.getAttribute('aria-current') !== 'page') return;
      if (!a.classList.contains('is-active')) {
        const api = core(), old = side && lastCurrent.get(side);
        if (fly && api) {
          if (old && old !== a && old.isConnected && old.getAttribute('aria-current') !== 'page') old.classList.add('is-active');
          api.sidebarSelect(a);
        } else {
          a.classList.add('is-active');
        }
      }
      if (side) lastCurrent.set(side, a);
    };
    take(false);
    const mo = new MutationObserver(() => take(true));
    mo.observe(a, { attributes: true, attributeFilter: ['aria-current', 'class'] });
    return () => mo.disconnect();
  }, [current]);
  return drawLink(settings, as, {
    ref: el,
    className: cx('ins-shell-link', first && 'is-active', className),
    'aria-current': first ? 'page' : undefined,
    'data-keywords': keywords,
    'data-ins-dot': dot ? '' : undefined,
    ...rest,
    children: (
      <>
        {icon}
        {children}
        {badge != null && <span className="ins-shell-link-badge">{badge}</span>}
        {newDot(dot)}
      </>
    )
  });
});

export interface TopbarProps extends HTMLAttributes<HTMLElement> {
  start?: ReactNode;
  center?: ReactNode;
  end?: ReactNode;
}
export const Topbar = forwardRef<HTMLElement, TopbarProps>(function Topbar({ start, center, end, className, children, ...rest }, ref) {
  return (
    <header ref={ref} className={cx('ins-topbar', className)} {...rest}>
      {start != null && <div className="ins-zone ins-zone--start">{start}</div>}
      {center != null && <div className="ins-zone ins-zone--center">{center}</div>}
      {end != null && <div className="ins-zone ins-zone--end">{end}</div>}
      {children}
    </header>
  );
});

export interface IslandProps extends HTMLAttributes<HTMLElement> {
  /** `icon` for a round icon button, `brand` for the logo, `title` for the page's name. */
  variant?: 'icon' | 'title' | 'brand';
  /** `button`, `a`… a plain `span` by default. */
  as?: ElementType;
  href?: string;
  style?: CSSProperties;
  /** The new-item dot on the top end corner. Say "new" in its name too: the dot is silent. */
  dot?: boolean;
}
/* One floating glass pill in the top bar. */
export const Island = forwardRef<HTMLElement, IslandProps>(function Island({ variant, as, dot, className, children, ...rest }, ref) {
  const Tag = as ?? (rest.href != null ? 'a' : 'span');
  return (
    <Tag ref={ref} className={cx('ins-island', variant && 'ins-island--' + variant, className)} data-ins-dot={dot ? '' : undefined} {...rest}>
      {children}
      {newDot(dot)}
    </Tag>
  );
});

export interface TopbarTitleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  sub?: ReactNode;
}
/* The page's name, centred in the bar. */
export const TopbarTitle = forwardRef<HTMLDivElement, TopbarTitleProps>(function TopbarTitle({ title, sub, className, ...rest }, ref) {
  return (
    <div ref={ref} className={cx('ins-island', 'ins-island--title', className)} {...rest}>
      <span className="ins-shell-head">
        <span className="ins-shell-title">{title}</span>
        {sub != null && <span className="ins-shell-sub">{sub}</span>}
      </span>
    </div>
  );
});

export interface SidebarToggleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
}
/* The menu button: collapses the sidebar on a desktop, opens the drawer on a phone. */
export const SidebarToggle = forwardRef<HTMLButtonElement, SidebarToggleProps>(function SidebarToggle({ label, className, ...rest }, ref) {
  const s = useStrings();
  return <button ref={ref} type="button" className={cx('ins-island', 'ins-island--icon', className)} data-ins-sidebar="" aria-label={label ?? s.menu} {...rest} />;
});

export interface ThemeToggleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `system` forgets the choice and follows the OS again; nothing flips between light and dark. */
  mode?: ThemeMode;
}
/* The theme switch, with the core's circle growing out of it. Its `aria-pressed` is
   the theme actually showing, which only the browser knows: the server's HTML and
   the first render cannot agree on it, and are not asked to. */
export const ThemeToggle = forwardRef<HTMLButtonElement, ThemeToggleProps>(function ThemeToggle({ mode, ...rest }, ref) {
  const el = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  /* The core writes this in its first scan, which ran before this button existed. */
  useEffect(() => {
    const api = core();
    if (api && el.current && !mode) el.current.setAttribute('aria-pressed', String(api.theme() === 'dark'));
  }, [mode]);
  return <button ref={el} type="button" data-ins-theme-toggle={mode ?? ''} suppressHydrationWarning {...rest} />;
});

/* ---------------------------------------------------------- bottom nav */

const BottomNavContext = createContext<{ current: string | undefined }>({ current: undefined });

export interface BottomNavProps extends Omit<HTMLAttributes<HTMLElement>, 'defaultValue' | 'onChange'> {
  /** The nav's name for a screen reader. */
  label: string;
  /** The current item's `value` (`aria-current="page"`). With a router, the path. */
  value?: string;
  defaultValue?: string;
  /** A press on another item. */
  onValueChange?: (value: string) => void;
  /** A press on the current item again: back to the top, say. */
  onReselect?: (value: string, index: number) => void;
}
/* A phone's main pages at the screen's foot. Hide it on wide screens with `className="ins-hide-above-md"`. */
export const BottomNav = forwardRef<HTMLElement, BottomNavProps>(function BottomNav(
  { label, value, defaultValue, onValueChange, onReselect, className, children, ...rest },
  ref
) {
  const el = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const [, force] = useState(0);
  useInsEvent<{ el: Element; index: number; again: boolean }>(
    'ins:bottomnav',
    (d) => {
      const v = d.el.getAttribute('data-value');
      if (v === null) return;
      if (d.again) {
        onReselect?.(v, d.index);
        return;
      }
      if (value === undefined) setOwn(v);
      else force((n) => n + 1);
      onValueChange?.(v);
    },
    (d) => d.el.closest('.ins-bottomnav') === el.current
  );
  /* The core measures the nav once it is in the page, for a floating button to rise above it. */
  useIsoLayoutEffect(() => {
    if (el.current) core()?.init(el.current);
  }, []);
  /* After the first render the core owns `aria-current`, so a new value flies the pill there. */
  useIsoLayoutEffect(() => {
    const nav = el.current;
    if (!nav || current === undefined) return;
    const items = Array.from(nav.querySelectorAll('.ins-bottomnav-item'));
    const want = items.findIndex((i) => i.getAttribute('data-value') === current);
    if (want < 0) return;
    const api = core();
    if (api?.bottomNav) {
      if (api.bottomNav(nav) !== want) api.bottomNav(nav, want);
      return;
    }
    items.forEach((it, i) => (i === want ? it.setAttribute('aria-current', 'page') : it.removeAttribute('aria-current')));
  });
  return (
    <nav ref={el} className={cx('ins-bottomnav', className)} aria-label={label} {...rest}>
      <BottomNavContext.Provider value={{ current }}>{children}</BottomNavContext.Provider>
    </nav>
  );
});

export interface BottomNavItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'>, LinkAs {
  /** Which item this is, in `BottomNav`'s `value`. */
  value: string;
  icon: ReactNode;
  label: ReactNode;
  /** A count on the icon's corner. */
  badge?: ReactNode;
  /** The new-item dot on the icon's corner. Say "new" in the label too: the dot is silent. */
  dot?: boolean;
  /** A link to its page; a button otherwise, for an app that changes the page itself. */
  href?: string;
}
export const BottomNavItem = forwardRef<HTMLButtonElement | HTMLAnchorElement, BottomNavItemProps>(function BottomNavItem(
  { value, icon, label, badge, dot, href, as, to, replace, state, end, className, ...rest },
  ref
) {
  const settings = useInsiyab();
  const { current } = useContext(BottomNavContext);
  const [first] = useState(current === value);
  const own = {
    className: cx('ins-bottomnav-item', className),
    'data-value': value,
    'aria-current': first ? ('page' as const) : undefined,
    'data-ins-dot': dot ? '' : undefined,
    children: (
      <>
        <span className="ins-bottomnav-ico">{icon}</span>
        <span className="ins-bottomnav-label">{label}</span>
        {badge != null && <span className="ins-bottomnav-badge">{badge}</span>}
        {newDot(dot)}
      </>
    )
  };
  if (href != null || as) return drawLink(settings, as, { ...(rest as HTMLAttributes<HTMLAnchorElement>), ...own, ref, href, to, replace, state, end });
  return <button type="button" {...rest} {...own} ref={ref as never} />;
});
