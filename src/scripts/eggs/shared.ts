/**
 * Small helpers shared by the easter eggs (src/scripts/eggs/*). Kept tiny: the loader
 * imports this file on every page, everything else loads on demand.
 */
export type EggLang = 'de' | 'en';

/** Page language from <html lang>, German by default. */
export const pageLang = (): EggLang => (document.documentElement.lang.startsWith('en') ? 'en' : 'de');

export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True while the user types into a form field: eggs never react there. */
export const inField = (t: EventTarget | null): boolean =>
  t instanceof Element && !!t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');

/** Any modal or non-modal <dialog> open (search, QUESTLOG, film, terminal …). */
export const dialogOpen = (): boolean => !!document.querySelector('dialog[open]');

/** Adds a <style> once; lazy eggs bring their own CSS so the page CSS stays untouched. */
export function injectStyle(id: string, css: string): void {
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id;
  s.textContent = css;
  document.head.append(s);
}
