import { DestroyRef, Signal, inject, signal } from '@angular/core';

/** Punto de quiebre `lg` de Tailwind: desde aquí el carrito vive en su propia columna. */
export const DESKTOP_QUERY = '(min-width: 1024px)';

/**
 * Señal que sigue una media query. Sirve cuando la diferencia entre tamaños no
 * es solo de estilo sino de estructura (un panel en columna o en una hoja).
 */
export function mediaQuery(query: string): Signal<boolean> {
  if (typeof window === 'undefined' || !window.matchMedia) { return signal(false); }

  const list = window.matchMedia(query);
  const matches = signal(list.matches);
  const listener = (event: MediaQueryListEvent) => matches.set(event.matches);

  list.addEventListener('change', listener);
  inject(DestroyRef).onDestroy(() => list.removeEventListener('change', listener));

  return matches.asReadonly();
}
