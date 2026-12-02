import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../../core/api/api-error';
import { BusinessApi } from '../../../core/api/business.api';
import { loadable } from '../../../core/data/loadable';
import { applyServerErrors } from '../../../core/forms/form-errors';
import { Business } from '../../../core/models/business';
import { ToastService } from '../../../core/ui/toast.service';
import { ErrorStateComponent, SlowNoticeComponent } from '../../../shared/ui/states.component';
import { FieldErrorComponent, invalid } from '../../../shared/ui/field-error.component';

type BusinessField = keyof Business;

const FIELDS: { name: BusinessField; label: string; autocomplete: string; type: string; wide?: boolean }[] = [
  { name: 'name', label: 'Nombre del negocio', autocomplete: 'organization', type: 'text', wide: true },
  { name: 'address', label: 'Dirección', autocomplete: 'street-address', type: 'text', wide: true },
  { name: 'city', label: 'Ciudad', autocomplete: 'address-level2', type: 'text' },
  { name: 'state', label: 'Departamento', autocomplete: 'address-level1', type: 'text' },
  { name: 'phone', label: 'Teléfono', autocomplete: 'tel', type: 'tel' },
];

/** Datos que encabezan cada recibo. Un único registro: se crea la primera vez y luego se edita. */
@Component({
  selector: 'app-business-page',
  standalone: true,
  imports: [ReactiveFormsModule, ErrorStateComponent, SlowNoticeComponent, FieldErrorComponent],
  template: `
    <div class="flex flex-col gap-4 lg:h-full lg:overflow-y-auto">
      <app-slow-notice [show]="business.slow()" />

      <section class="card w-full max-w-2xl" aria-labelledby="business-title">
        @if (business.initialLoading()) {
          <div class="card-body space-y-4" aria-hidden="true">
            <div class="skeleton h-6 w-48"></div>
            @for (row of skeletonRows; track row) { <div class="skeleton h-11 w-full"></div> }
          </div>
          <p class="sr-only" role="status">Cargando datos del negocio…</p>
        } @else if (business.failed()) {
          <app-error-state heading="No pudimos cargar los datos del negocio" (retry)="business.load()" />
        } @else {
          <div class="card-header">
            <div>
              <h2 class="card-title" id="business-title">{{ configured() ? 'Datos del negocio' : 'Configura los datos del negocio' }}</h2>
              <p class="text-sm text-fg-muted">Aparecen en el encabezado de cada recibo de venta.</p>
            </div>
          </div>

          <form class="card-body grid gap-4 sm:grid-cols-2" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (formError()) {
              <p class="alert-danger sm:col-span-2" role="alert">
                <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ formError() }}
              </p>
            }

            @for (field of fields; track field.name) {
              <div [class]="field.wide ? 'field sm:col-span-2' : 'field'">
                <label class="field-label" [for]="'business-' + field.name">{{ field.label }}</label>
                <input
                  class="field-input"
                  [id]="'business-' + field.name"
                  [type]="field.type"
                  [formControlName]="field.name"
                  [attr.autocomplete]="field.autocomplete"
                  [attr.inputmode]="field.type === 'tel' ? 'tel' : null"
                  [attr.aria-invalid]="isInvalid(form.controls[field.name])"
                  [attr.aria-describedby]="'business-' + field.name + '-error'"
                />
                <app-field-error [control]="form.controls[field.name]" [id]="'business-' + field.name + '-error'" />
              </div>
            }

            <div class="flex justify-end sm:col-span-2">
              <button type="submit" class="btn-primary" [disabled]="saving()">
                @if (saving()) {
                  <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Guardando…
                } @else {
                  Guardar datos
                }
              </button>
            </div>
          </form>
        }
      </section>
    </div>
  `,
})
export default class BusinessPage {
  private readonly api = inject(BusinessApi);
  private readonly toast = inject(ToastService);

  protected readonly fields = FIELDS;
  protected readonly skeletonRows = [1, 2, 3];
  protected readonly isInvalid = invalid;
  protected readonly business = loadable(() => this.api.get());
  /** `null` (404) significa que todavía no se configuró: se muestra el formulario vacío. */
  protected readonly configured = computed(() => this.business.value() !== null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    address: ['', [Validators.required, Validators.maxLength(160)]],
    city: ['', [Validators.required, Validators.maxLength(80)]],
    state: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^[\d\s+()-]+$/)]],
  });

  constructor() {
    this.business.load();
    effect(() => {
      const business = this.business.value();
      if (business) { untracked(() => this.form.reset(business)); }
    });
  }

  protected submit(): void {
    if (this.saving()) { return; }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const business: Business = {
      name: value.name.trim(),
      address: value.address.trim(),
      city: value.city.trim(),
      state: value.state.trim(),
      phone: value.phone.trim(),
    };

    this.saving.set(true);
    this.formError.set(null);
    this.api.save(business).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.business.update(() => saved);
        this.toast.success('Datos del negocio guardados.');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (!applyServerErrors(this.form, error)) {
          this.formError.set(errorMessage(error, 'No pudimos guardar los datos. Inténtalo de nuevo.'));
        }
      },
    });
  }
}
