import { DestroyRef, computed, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

export type LoadStatus = 'loading' | 'ready' | 'error';

/** A partir de aquí la carga se considera lenta y se explica por qué puede tardar. */
const SLOW_AFTER_MS = 10_000;

/**
 * Estado de una carga de datos. Toda carga termina en uno de tres estados
 * —datos, error o (si la lista viene vacía) vacío— y nunca muestra ceros ni
 * listas vacías mientras espera o tras fallar.
 */
export class Loadable<T> {
  private readonly state = signal<LoadStatus>('loading');
  private readonly data = signal<T | null>(null);
  private readonly failure = signal<unknown>(null);
  private readonly slowFlag = signal(false);

  private subscription?: Subscription;
  private destroyed = false;
  private slowTimer?: ReturnType<typeof setTimeout>;

  readonly status = this.state.asReadonly();
  readonly value = this.data.asReadonly();
  readonly error = this.failure.asReadonly();
  /** La carga lleva más de 10 s: probablemente el servidor se está iniciando. */
  readonly slow = this.slowFlag.asReadonly();

  /** Primera carga: no hay nada que mostrar todavía. */
  readonly initialLoading = computed(() => this.state() === 'loading' && this.data() === null);
  /** Falló y no hay datos previos que mostrar. */
  readonly failed = computed(() => this.state() === 'error' && this.data() === null);

  constructor(private readonly source: () => Observable<T>) {}

  load(): void {
    // Una respuesta que llega después de salir de la pantalla no debe relanzar nada.
    if (this.destroyed) { return; }
    this.subscription?.unsubscribe();
    this.state.set('loading');
    this.failure.set(null);
    this.startSlowTimer();

    this.subscription = this.source().subscribe({
      next: (value) => {
        this.data.set(value);
        this.state.set('ready');
        this.stopSlowTimer();
      },
      error: (error: unknown) => {
        this.failure.set(error);
        this.state.set('error');
        this.stopSlowTimer();
      },
    });
  }

  /** Reemplaza el valor sin volver a pedirlo (tras una mutación confirmada). */
  update(mutate: (current: T | null) => T): void {
    this.data.set(mutate(this.data()));
  }

  destroy(): void {
    this.destroyed = true;
    this.subscription?.unsubscribe();
    this.stopSlowTimer();
  }

  private startSlowTimer(): void {
    this.stopSlowTimer();
    this.slowTimer = setTimeout(() => this.slowFlag.set(true), SLOW_AFTER_MS);
  }

  private stopSlowTimer(): void {
    clearTimeout(this.slowTimer);
    this.slowFlag.set(false);
  }
}

/** Crea un `Loadable` atado al ciclo de vida del componente que lo usa. */
export function loadable<T>(source: () => Observable<T>): Loadable<T> {
  const resource = new Loadable(source);
  inject(DestroyRef).onDestroy(() => resource.destroy());
  return resource;
}
