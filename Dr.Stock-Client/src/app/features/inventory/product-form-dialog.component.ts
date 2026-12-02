import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/api/api-error';
import { ProductsApi } from '../../core/api/products.api';
import { MoneyPipe } from '../../core/format/format.pipes';
import { applyServerErrors } from '../../core/forms/form-errors';
import { integerValidator, optionalText, toInteger } from '../../core/forms/validators';
import { Product, ProductInput } from '../../core/models/product';
import { DialogComponent } from '../../shared/ui/dialog/dialog.component';
import { FieldErrorComponent, invalid } from '../../shared/ui/field-error.component';
import { suggestedPrice } from './inventory-filter';

/** Alta y edición de productos. Guarda por su cuenta y avisa al padre con el resultado. */
@Component({
  selector: 'app-product-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, DialogComponent, FieldErrorComponent, MoneyPipe],
  template: `
    <app-dialog [heading]="heading()" [open]="open()" [busy]="saving()" size="lg" (closed)="closed.emit()">
      @if (formError()) {
        <p class="alert-danger mb-4" role="alert">
          <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ formError() }}
        </p>
      }

      <form id="product-form" class="grid gap-4 sm:grid-cols-2" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field sm:col-span-2">
          <label class="field-label" for="product-name">Nombre</label>
          <input id="product-name" class="field-input" formControlName="name" autocomplete="off"
                 [attr.aria-invalid]="isInvalid(form.controls.name)" aria-describedby="product-name-error" />
          <app-field-error [control]="form.controls.name" id="product-name-error" />
        </div>

        <div class="field sm:col-span-2">
          <label class="field-label" for="product-description">Descripción <span class="field-optional">(opcional)</span></label>
          <textarea id="product-description" class="field-input" rows="2" formControlName="description"
                    [attr.aria-invalid]="isInvalid(form.controls.description)" aria-describedby="product-description-error"></textarea>
          <app-field-error [control]="form.controls.description" id="product-description-error" />
        </div>

        <div class="field sm:col-span-2">
          <label class="field-label" for="product-price">Precio de venta</label>
          <div class="relative">
            <span class="field-icon" aria-hidden="true">$</span>
            <input id="product-price" class="field-input-icon num" formControlName="price" inputmode="numeric" autocomplete="off"
                   [attr.aria-invalid]="isInvalid(form.controls.price)" aria-describedby="product-price-hint product-price-error" />
          </div>
          <p class="field-hint" id="product-price-hint">En pesos, sin puntos ni decimales.</p>
          <app-field-error [control]="form.controls.price" id="product-price-error" />

          <details class="group mt-1 rounded-control border border-divider" [open]="calculatorOpen()" (toggle)="onCalculatorToggle($event)">
            <summary class="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium text-brand-800 [&::-webkit-details-marker]:hidden">
              <i class="bi bi-calculator" aria-hidden="true"></i> Calcular desde el costo
              <i class="bi bi-chevron-down ml-auto text-xs transition-transform duration-short group-open:rotate-180" aria-hidden="true"></i>
            </summary>
            <div class="grid gap-3 border-t border-divider p-3 sm:grid-cols-2" [formGroup]="calculator">
              <div class="field">
                <label class="field-label" for="calc-cost">Costo por unidad</label>
                <div class="relative">
                  <span class="field-icon" aria-hidden="true">$</span>
                  <input id="calc-cost" class="field-input-icon num" formControlName="cost" inputmode="numeric" autocomplete="off" />
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="calc-margin">Margen sobre el precio (%)</label>
                <input id="calc-margin" class="field-input num" formControlName="margin" inputmode="numeric" autocomplete="off"
                       aria-describedby="calc-margin-hint" />
                <p class="field-hint" id="calc-margin-hint">Entre 0 y 95.</p>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-3 sm:col-span-2" aria-live="polite">
                @if (suggestion(); as price) {
                  <p class="text-sm text-fg-secondary">Precio sugerido: <strong class="num text-fg">{{ price | money }}</strong></p>
                  <button type="button" class="btn-tonal btn-sm" (click)="useSuggestion(price)">Usar este precio</button>
                } @else {
                  <p class="text-sm text-fg-muted">Escribe el costo y un margen entre 0 y 95 para ver el precio.</p>
                }
              </div>
            </div>
          </details>
        </div>

        <div class="field">
          <label class="field-label" for="product-stock">Stock actual</label>
          <input id="product-stock" class="field-input num" formControlName="stock" inputmode="numeric" autocomplete="off"
                 [attr.aria-invalid]="isInvalid(form.controls.stock)" aria-describedby="product-stock-error" />
          <app-field-error [control]="form.controls.stock" id="product-stock-error" />
        </div>

        <div class="field">
          <label class="field-label" for="product-min-stock">Stock mínimo</label>
          <input id="product-min-stock" class="field-input num" formControlName="minStock" inputmode="numeric" autocomplete="off"
                 [attr.aria-invalid]="isInvalid(form.controls.minStock)" aria-describedby="product-min-stock-hint product-min-stock-error" />
          <p class="field-hint" id="product-min-stock-hint">Te avisamos en Reposición cuando el stock llegue a este número.</p>
          <app-field-error [control]="form.controls.minStock" id="product-min-stock-error" />
        </div>

        <div class="field">
          <label class="field-label" for="product-category">Categoría <span class="field-optional">(opcional)</span></label>
          <input id="product-category" class="field-input" formControlName="category" list="product-categories" autocomplete="off" />
          <datalist id="product-categories">
            @for (category of categories(); track category) { <option [value]="category"></option> }
          </datalist>
        </div>

        <div class="field">
          <label class="field-label" for="product-provider">Proveedor <span class="field-optional">(opcional)</span></label>
          <input id="product-provider" class="field-input" formControlName="provider" list="product-providers" autocomplete="off" />
          <datalist id="product-providers">
            @for (provider of providers(); track provider) { <option [value]="provider"></option> }
          </datalist>
        </div>
      </form>

      <ng-container dialog-footer>
        <button type="button" class="btn-ghost" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="product-form" class="btn-primary" [disabled]="saving()">
          @if (saving()) {
            <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Guardando…
          } @else {
            {{ product() ? 'Guardar cambios' : 'Crear producto' }}
          }
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class ProductFormDialogComponent {
  private readonly api = inject(ProductsApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly open = input(false);
  /** Producto a editar; `null` para crear uno nuevo. */
  readonly product = input<Product | null>(null);
  readonly categories = input<string[]>([]);
  readonly providers = input<string[]>([]);

  readonly saved = output<{ product: Product; created: boolean }>();
  readonly closed = output<void>();

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly calculatorOpen = signal(false);
  protected readonly isInvalid = invalid;

  protected readonly heading = computed(() => {
    const product = this.product();
    return product ? `Editar «${product.name}»` : 'Nuevo producto';
  });

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
    price: ['', [Validators.required, integerValidator, Validators.min(1)]],
    stock: ['', [Validators.required, integerValidator]],
    minStock: ['', [Validators.required, integerValidator]],
    category: ['', [Validators.maxLength(80)]],
    provider: ['', [Validators.maxLength(80)]],
  });

  protected readonly calculator = this.fb.group({
    cost: ['', [integerValidator]],
    margin: ['30', [integerValidator, Validators.max(95)]],
  });

  private readonly calculatorValue = toSignal(this.calculator.valueChanges, {
    initialValue: this.calculator.getRawValue(),
  });

  protected readonly suggestion = computed(() => {
    const { cost, margin } = this.calculatorValue();
    const costValue = toInteger(cost);
    const marginValue = toInteger(margin);
    return costValue === null || marginValue === null ? null : suggestedPrice(costValue, marginValue);
  });

  constructor() {
    // Cada vez que se abre, el formulario arranca con el producto elegido (o vacío).
    effect(() => {
      if (!this.open()) { return; }
      const product = this.product();
      untracked(() => this.reset(product));
    });
  }

  protected onCalculatorToggle(event: Event): void {
    this.calculatorOpen.set((event.target as HTMLDetailsElement).open);
  }

  protected useSuggestion(price: number): void {
    this.form.controls.price.setValue(String(price));
    this.form.controls.price.markAsTouched();
    this.calculatorOpen.set(false);
    document.getElementById('product-price')?.focus();
  }

  protected submit(): void {
    if (this.saving()) { return; }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const existing = this.product();
    const input = this.toInput();
    const request = existing ? this.api.update(existing.id, input) : this.api.create(input);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: (product) => {
        this.saving.set(false);
        this.saved.emit({ product, created: !existing });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (!applyServerErrors(this.form, error)) {
          this.formError.set(errorMessage(error, 'No pudimos guardar el producto. Inténtalo de nuevo.'));
        }
      },
    });
  }

  private reset(product: Product | null): void {
    this.formError.set(null);
    this.calculatorOpen.set(false);
    this.calculator.reset({ cost: '', margin: '30' });
    this.form.reset({
      name: product?.name ?? '',
      description: product?.description ?? '',
      price: product ? String(product.price) : '',
      stock: product ? String(product.stock) : '',
      minStock: product ? String(product.minStock) : '5',
      category: product?.category ?? '',
      provider: product?.provider ?? '',
    });
  }

  private toInput(): ProductInput {
    const value = this.form.getRawValue();
    return {
      name: value.name.trim(),
      description: optionalText(value.description),
      price: toInteger(value.price) ?? 0,
      stock: toInteger(value.stock) ?? 0,
      minStock: toInteger(value.minStock) ?? 0,
      category: optionalText(value.category),
      provider: optionalText(value.provider),
    };
  }
}
