'use client';
import {
  createContext,
  forwardRef,
  useContext,
  useImperativeHandle,
  useMemo,
  useRef,
  type AnchorHTMLAttributes,
  type ElementType,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref
} from 'react';
import { core, type BrandOptions } from './core.js';
import { wrapperStrings, type WrapperStrings } from './strings.js';
import { useIsoLayoutEffect } from './util.js';

/* ------------------------------------------------------------------ links */

/** What a link component is handed: the anchor's attributes, with the address in `href`. */
export type LinkRenderProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; ref?: Ref<HTMLAnchorElement> };
/** Renders every link the components draw, for a router: `(p) => <Link to={p.href} {...p} />`. */
export type RenderLink = (props: LinkRenderProps) => ReactNode;

/** The link props every link-drawing component takes. */
export interface LinkAs {
  /** The element the link is drawn as: a router's `Link` or `NavLink`. Its own props (`to`, `end`, `replace`…) pass straight through, and a `NavLink`'s `aria-current` is the current page, as `current` would be. */
  as?: ElementType;
  /** A router's address, passed on to `as`. */
  to?: unknown;
  replace?: boolean;
  state?: unknown;
  end?: boolean;
}

/* ---------------------------------------------------------------- context */

export interface InsiyabSettings {
  lang: string;
  strings: WrapperStrings;
  renderLink?: RenderLink;
}

const DEFAULTS: InsiyabSettings = { lang: 'ar', strings: wrapperStrings('ar') };
const InsiyabContext = createContext<InsiyabSettings>(DEFAULTS);

/** The provider's settings; outside one, Arabic and plain `<a>` links. */
export function useInsiyab(): InsiyabSettings {
  return useContext(InsiyabContext);
}

/** The components' words in the provider's language. */
export function useStrings(): WrapperStrings {
  return useContext(InsiyabContext).strings;
}

/* A link, drawn the way the page asked: as the component given in `as`, through the provider's `renderLink`, or as a plain `<a>`. */
export function drawLink(settings: InsiyabSettings, as: ElementType | undefined, props: Record<string, unknown>): ReactElement {
  if (as) {
    const As = as;
    return <As {...props} />;
  }
  if (settings.renderLink && typeof props.href === 'string') return <>{settings.renderLink(props as unknown as LinkRenderProps)}</>;
  return <a {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)} />;
}

/* --------------------------------------------------------------- provider */

/** Strings for the components and for the core: the components' own keys (`WrapperStrings`), the core's (`ok`, `choose`…), and a plugin's under its name (`{ notify: { title: '…' } }`). */
export type StringsInput = Partial<WrapperStrings> & { [key: string]: unknown };

export interface BrandSpec extends BrandOptions {
  primary: string;
}

export interface InsiyabProviderProps {
  /** The components' language, `ar` by default. Two letters or a full tag. */
  lang?: string;
  /** Words to replace, in that language. Handed to the core as well, with `Insiyab.strings()`. */
  strings?: StringsInput;
  /** The brand colour, or `{ primary, accent, persist }`. `null` goes back to the stylesheet's. */
  brand?: string | BrandSpec | null;
  /** `touch` for 44px controls whatever the pointer, `compact` for the desk sizes on a touch screen. Left out, the pointer decides. */
  density?: 'touch' | 'compact';
  /** How every date field shows its date, as `data-ins-date-format` on <html>: `yyyy-MM-dd`. */
  dateFormat?: string;
  /** How every time field shows its time, as `data-ins-time-format` on <html>: `hh:mm a`. */
  timeFormat?: string;
  /** Draws every link the components draw: a router's `Link`. */
  renderLink?: RenderLink;
  children?: ReactNode;
}

const ROOT_ATTRS = { density: 'data-ins-density', dateFormat: 'data-ins-date-format', timeFormat: 'data-ins-time-format' } as const;

/* Settings for the components under it, and the page-wide ones on <html>. The core's words are handed over while rendering rather than after: a date field below builds in its own layout effect, which runs before this component's, and it names its calendar button from the words it finds then. The attributes on <html> go on the same way, so a field builds in the format it will keep. */
export function InsiyabProvider({ lang = 'ar', strings, brand, density, dateFormat, timeFormat, renderLink, children }: InsiyabProviderProps) {
  const handed = useRef<{ lang: string; strings?: StringsInput } | null>(null);
  if (typeof window !== 'undefined') {
    const api = core();
    if (api && strings && (handed.current?.lang !== lang || handed.current?.strings !== strings)) {
      api.strings(lang, strings);
      handed.current = { lang, strings };
    }
    const root = document.documentElement;
    const want = { density, dateFormat, timeFormat };
    for (const key of Object.keys(ROOT_ATTRS) as Array<keyof typeof ROOT_ATTRS>) {
      const v = want[key], name = ROOT_ATTRS[key];
      if (v && root.getAttribute(name) !== v) root.setAttribute(name, v);
    }
  }

  /* What this provider put on <html>, taken off again when a value goes or it unmounts. */
  useIsoLayoutEffect(() => {
    const root = document.documentElement;
    const want = { density, dateFormat, timeFormat };
    for (const key of Object.keys(ROOT_ATTRS) as Array<keyof typeof ROOT_ATTRS>) {
      if (!want[key]) root.removeAttribute(ROOT_ATTRS[key]);
    }
    /* Fields built before a format arrived show their value again in it. */
    const api = core();
    if (api && (dateFormat !== undefined || timeFormat !== undefined)) {
      document.querySelectorAll('[data-ins-date-ready], [data-ins-time-ready]').forEach((el) => api.date(el, api.date(el) ?? ''));
    }
    return () => {
      for (const key of Object.keys(ROOT_ATTRS) as Array<keyof typeof ROOT_ATTRS>) if (want[key]) root.removeAttribute(ROOT_ATTRS[key]);
    };
  }, [density, dateFormat, timeFormat]);

  const spec = typeof brand === 'string' ? { primary: brand } : brand;
  useBrand(spec === undefined ? undefined : spec === null ? null : spec.primary, spec ? { accent: spec.accent, persist: spec.persist } : undefined);

  const own = strings as Partial<WrapperStrings> | undefined;
  const value = useMemo<InsiyabSettings>(() => ({ lang, strings: wrapperStrings(lang, own), renderLink }), [lang, own, renderLink]);
  return <InsiyabContext.Provider value={value}>{children}</InsiyabContext.Provider>;
}

/* ------------------------------------------------------------------ brand */

/** Sets the page's brand while mounted: `useBrand('#0A7F5C', { accent: '#2E7BF6' })`. `undefined` leaves the brand alone, `null` goes back to the stylesheet's. With `persist`, the boot script paints it before the first paint of the next visit. */
export function useBrand(primary: string | null | undefined, options: BrandOptions = {}): void {
  const { accent, persist } = options;
  useIsoLayoutEffect(() => {
    if (primary === undefined) return;
    const api = core();
    if (!api) return;
    api.brand(primary, { accent, persist });
  }, [primary, accent, persist]);
}

export interface BrandScopeProps extends HTMLAttributes<HTMLElement> {
  /** The brand colour for what is inside: a preview of a palette, say. */
  primary: string;
  accent?: string;
  as?: ElementType;
}
/* A part of the page in a brand of its own, leaving the page's alone: `Insiyab.brand(primary, { accent, scope })` on this element, derived again when the theme changes, taken off when it unmounts. */
export const BrandScope = forwardRef<HTMLElement, BrandScopeProps>(function BrandScope({ primary, accent, as: Tag = 'div', ...rest }, ref) {
  const el = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  useIsoLayoutEffect(() => {
    const node = el.current, api = core();
    if (!node || !api) return;
    api.brand(primary, { accent, scope: node });
  }, [primary, accent]);
  useIsoLayoutEffect(() => {
    const node = el.current;
    return () => {
      if (node) core()?.brand(null, { scope: node });
    };
  }, []);
  return <Tag ref={el} {...rest} />;
});
