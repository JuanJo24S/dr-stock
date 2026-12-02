import { Location } from '@angular/common';
import { effect, inject, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

/**
 * Refleja en la URL el estado de una vista (búsqueda, filtro) para que se
 * pueda recargar o compartir tal cual. Usa `replaceState` y no una navegación:
 * escribir en la búsqueda no debe llenar el historial ni mover el scroll.
 */
export function syncQueryParams(params: () => Record<string, string | null>): void {
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const location = inject(Location);

  effect(() => {
    const queryParams = params();
    untracked(() => {
      const url = router.createUrlTree([], { relativeTo: route, queryParams }).toString();
      if (url !== location.path()) { location.replaceState(url); }
    });
  });
}
