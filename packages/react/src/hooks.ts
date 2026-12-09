'use client';
import { useEffect, useMemo, useState } from 'react';
import { core, type ThemeMode, type ToastOptions } from './core.js';
import { useInsEvent } from './util.js';

/* The theme actually showing, and a setter that remembers the choice (`system`
   forgets it). `undefined` on the server and in the first render, which cannot know. */
export function useTheme(): [theme: 'dark' | 'light' | undefined, setTheme: (mode: ThemeMode) => void] {
  const [theme, setTheme] = useState<'dark' | 'light'>();
  useEffect(() => setTheme(core()?.theme()), []);
  useInsEvent<{ theme: 'dark' | 'light' }>('ins:theme', (d) => setTheme(d.theme), () => true);
  return [theme, (mode) => core()?.theme(mode)];
}

/* Any of the core's `ins:*` events, for as long as the component is mounted. */
export function useInsiyabEvent<D = unknown>(name: `ins:${string}`, handler: (detail: D, event: CustomEvent<D>) => void): void {
  useInsEvent<D>(name, handler, () => true);
}

export interface ToastApi {
  /** A toast; its id comes back, for `dismiss`. `info` unless `tone` says otherwise. */
  show(message: string, options?: ToastOptions): string | null;
  success(message: string, options?: Omit<ToastOptions, 'tone'>): string | null;
  /** Announced at once to a screen reader, as an alert. */
  error(message: string, options?: Omit<ToastOptions, 'tone'>): string | null;
  warn(message: string, options?: Omit<ToastOptions, 'tone'>): string | null;
  info(message: string, options?: Omit<ToastOptions, 'tone'>): string | null;
  /** One toast by its id; with nothing, all of them. */
  dismiss(id?: string): void;
}

/* The core's toasts, with names a React app expects. No provider and no state: the core owns the toasts, and a toast survives the component that raised it (a save that closes the page's dialog still says it saved). */
export function useToast(): ToastApi {
  return useMemo<ToastApi>(() => {
    const show = (message: string, options: ToastOptions = {}) => core()?.toast(message, options) ?? null;
    return {
      show,
      success: (m, o) => show(m, { ...o, tone: 'ok' }),
      error: (m, o) => show(m, { ...o, tone: 'bad' }),
      warn: (m, o) => show(m, { ...o, tone: 'warn' }),
      info: (m, o) => show(m, { ...o, tone: 'info' }),
      dismiss: (id) => {
        core()?.toast.dismiss(id);
      }
    };
  }, []);
}
