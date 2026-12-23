/* The core, as React sees it: `window.Insiyab`, typed. The wrapper never bundles
   the core. The page loads it (a <script> in <head>, or `import 'insiyab'`), and
   every component asks for it here, at the moment it needs it, so a component
   rendered on a server or before the script arrives simply renders its markup. */

export type Tone = 'ok' | 'warn' | 'bad' | 'info';
export type ThemeMode = 'dark' | 'light' | 'system';
type Target = Element | string;

/** `toast(message, options)`: the toast's id comes back, for `dismissToast(id)`. */
export interface ToastOptions {
  tone?: Tone;
  /** Milliseconds before it leaves; `0` keeps it until it is dismissed. Five seconds by default. */
  duration?: number;
  /** One button in the toast: «تراجع», «عرض». The toast goes once it is pressed. */
  action?: { label: string; run: (event: MouseEvent, id: string) => void };
  /** Your own id: a toast with the same id replaces the one already showing. */
  id?: string;
}

export interface BrandOptions {
  /** A second, decorative colour: the orbs, the page mesh, the second wash. */
  accent?: string;
  /** Saved, so the boot script paints it before the first paint of the next visit. `false` forgets it. */
  persist?: boolean;
  /** An element (or a selector) that takes the brand instead of the page. */
  scope?: Element | string;
}

export interface ConfirmOptions {
  title?: string;
  confirm?: string;
  cancel?: string;
  tone?: 'danger';
}

/** `viewPicture(src, options)`: the picture plugin's viewer. */
export interface PictureOptions {
  /** The dialog's title and the picture's name for a screen reader. */
  title?: string;
  /** Fill the window, a tap zooming in; always so on a screen under 600px. */
  fill?: boolean;
  /** Where focus goes back when it closes; the focused element by default. */
  from?: Element;
}

export interface PhoneValue {
  value: string;
  country: string;
  valid: boolean;
}

export interface PaletteItemSpec {
  label: string;
  href?: string;
  run?: (event: MouseEvent) => void;
  group?: string;
  icon?: string | Element;
  keywords?: string | string[];
  hint?: string;
  key?: string;
}

export interface InsiyabApi {
  version: string;
  init<T extends Element | Document>(scope?: T): T;
  define(name: string, fn: (scope: Element | Document) => void): void;
  theme(mode?: ThemeMode): 'dark' | 'light';
  toggleTheme(): void;
  sidebar(state?: 'open' | 'collapsed' | 'toggle'): unknown;
  sidebarSelect(link: Target): unknown;
  brand(hex?: string | null, options?: BrandOptions): string | null;
  toast: {
    (message: string, tone?: Tone): HTMLElement | null;
    (message: string, options: ToastOptions): string | null;
    dismiss(target?: string | Element): boolean;
  };
  strings(lang: string, dict?: Record<string, unknown>): Record<string, unknown> | null;
  words<T>(el: Element | null, table: Record<string, T>, ns?: string): T;
  dialog(target: Target, action?: 'open' | 'close'): HTMLDialogElement | null;
  dismiss(target: Target): Element | null;
  tab(tab: Target): Element | null;
  navbar(target: Target, open?: boolean): unknown;
  confirm(message: string, options?: ConfirmOptions): Promise<boolean> | null;
  calendar(name: string, calendar?: unknown): unknown;
  norm(text: string): string;
  wizard(target: Target, step?: number): number | null;
  /** A date field's ISO value, a datetime field's `YYYY-MM-DDTHH:MM`, a time field's `HH:MM`; or set it. */
  date(input: Target, iso?: string): string | null;
  birth?: ((field: Target, value?: string) => string | null) & { reconfigure(field: Target): void };
  notify?(box: Target, which?: Element | string | 'all'): number | null;
  scrollTop(): number;
  /** Whether a button is busy, or make it so. */
  busy?(target: Target, on?: boolean): boolean | null;
  /** A numbered list's current item, or make another one current. */
  numlist?(target: Target, index?: number): number | null;
  /** A bottom nav's current item, or make another one current, with the pill's flight. */
  bottomNav?(target: Target, index?: number): number | null;
  /** Whether a guarded form has changes it would lose; `false` keeps what it holds as saved, `true` marks it unsaved. */
  guard?(target: Target, state?: boolean): boolean | null;
  color: {
    derive(hex: string, theme: 'dark' | 'light', accent?: string): Record<string, string>;
    shift(hex: string, amount: number): string;
    contrast(a: string, b: string): number | null;
    labelFor(hex: string): string;
  };
  /* The plugins add these when they are loaded. */
  otp?(field: Target, value?: string): string | null;
  phone?(field: Target, value?: string): PhoneValue | null;
  file?: ((field: Target, files?: File[]) => File[] | null) & {
    progress(file: File, fraction: number): void;
    done(file: File, id: string): void;
    fail(file: File, message?: string): void;
  };
  colorField?(field: Target, value?: string): string | null;
  tree?(target: Target, action?: string): unknown;
  carousel?(el: Target, index?: number): number | null;
  scrollspy?(nav: Target): Element | null;
  time?(scope?: Target): unknown;
  palette?: ((target?: Target | 'open' | 'close' | 'toggle', action?: 'open' | 'close' | 'toggle') => HTMLDialogElement | null) & {
    add(items: PaletteItemSpec | PaletteItemSpec[], target?: Target): HTMLElement[];
  };
  chart?: ((target: Target, data?: ChartDataSpec) => Element | null) & { release(fig: Element): void };
  month?(target: Target, value?: string | MonthSpec): string | null;
  sortable?(target: Target): Element[] | null;
  viewPicture?(src: string, options?: PictureOptions): Promise<void>;
  /** Opens a searchable pick's list. */
  pick?(target: Target): Element | null;
  /** A rich-text editor's HTML, or set it (cleaned first); `clean` is the cleaning on its own. */
  editor?: ((target: Target, html?: string) => string | null) & { clean(html: string): string };
}

/** Where a chart writes a value: on an axis, in the tooltip, in the legend, a donut's centre, or the words a screen reader gets. */
export type ChartWhere = 'axis' | 'tip' | 'legend' | 'total' | 'aria';

export interface ChartDataSpec {
  type?: string;
  labels: string[];
  series: Array<{ name: string; values: number[] }>;
  format?: ((value: number, where: ChartWhere) => string | null | undefined) | null;
  currency?: string | null;
  stack?: boolean;
  min?: number;
  max?: number;
  /** A scatter's reference line: `'diagonal'`, or a value on the up axis. */
  ref?: string | number | null;
}

export interface MonthEventSpec {
  date: string;
  title: string;
  id?: string;
  time?: string;
  duration?: number;
  tone?: string;
  href?: string;
  className?: string;
}

export interface MonthSpec {
  month?: string;
  date?: string;
  view?: 'month' | 'week' | 'day';
  events?: MonthEventSpec[];
}

declare global {
  interface Window {
    Insiyab?: InsiyabApi;
  }
}

let warned = false;

/* The core, or undefined on a server, before the script has run, or on a page
   that never loaded it. Said once in the console, in that last case. */
export function core(): InsiyabApi | undefined {
  if (typeof window === 'undefined') return undefined;
  const api = window.Insiyab;
  if (!api && !warned && typeof document !== 'undefined' && document.readyState !== 'loading') {
    warned = true;
    console.warn('[insiyab/react] window.Insiyab is missing: load insiyab.js in <head>, or import "insiyab", before the app renders.');
  }
  return api;
}

/* ------------------------------------------------------------ the functions */
/* The imperative calls, safe to make anywhere: on a server or with no core they do
   nothing and return what "nothing happened" looks like. */

export function toast(message: string, tone?: Tone): HTMLElement | null;
export function toast(message: string, options: ToastOptions): string | null;
export function toast(message: string, tone?: Tone | ToastOptions): HTMLElement | string | null {
  const api = core();
  if (!api) return null;
  return typeof tone === 'object' ? api.toast(message, tone) : api.toast(message, tone);
}

/** Takes a toast away by its id (or element); with nothing, every toast. */
export function dismissToast(target?: string | Element): boolean {
  return core()?.toast.dismiss(target) ?? false;
}

export function confirm(message: string, options?: ConfirmOptions): Promise<boolean> {
  return core()?.confirm(message, options) ?? Promise.resolve(false);
}

export function theme(mode?: ThemeMode): 'dark' | 'light' | undefined {
  return core()?.theme(mode);
}

export function toggleTheme(): void {
  core()?.toggleTheme();
}

export function brand(hex: string | null, options?: BrandOptions): void {
  core()?.brand(hex, options);
}

/** The core's words for a language, replaced or added to: `strings('en', { ok: 'Done' })`. */
export function strings(lang: string, dict: Record<string, unknown>): void {
  core()?.strings(lang, dict);
}

export function sidebar(state?: 'open' | 'collapsed' | 'toggle'): void {
  core()?.sidebar(state);
}

/** Opens a picture in the picture plugin's viewer; settles when it closes. Nothing happens without the plugin. */
export function viewPicture(src: string, options?: PictureOptions): Promise<void> {
  return core()?.viewPicture?.(src, options) ?? Promise.resolve();
}

/** Whether a guarded form holds changes it would lose; `false` keeps what it holds now as saved, `true` marks it unsaved. `false` without the core. */
export function guard(form: Element | string, state?: boolean): boolean {
  return core()?.guard?.(form, state) ?? false;
}

/** The editor plugin's cleaning on its own: HTML down to the tags the editor keeps. `null` without the plugin. */
export function cleanEditorHtml(html: string): string | null {
  return core()?.editor?.clean(html) ?? null;
}
