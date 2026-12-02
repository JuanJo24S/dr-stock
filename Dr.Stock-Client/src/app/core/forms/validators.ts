import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Acepta solo enteros: los campos numéricos son de texto con `inputmode="numeric"`. */
export const integerValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') { return null; }
  return /^\d+$/.test(String(value).trim()) ? null : { integer: true };
};

/** Valida que el campo de confirmación repita el valor del original. */
export function matchValidator(field: string, confirmation: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const original = group.get(field)?.value;
    const confirm = group.get(confirmation)?.value;
    return confirm && original !== confirm ? { mismatch: true } : null;
  };
}

/** Texto de un campo numérico a número; `null` si está vacío o no es un entero. */
export function toInteger(value: unknown): number | null {
  const text = String(value ?? '').trim();
  return /^\d+$/.test(text) ? Number(text) : null;
}

/** Texto opcional: vacío viaja como `null`, no como cadena en blanco. */
export function optionalText(value: unknown): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  return text === '' ? null : text;
}
