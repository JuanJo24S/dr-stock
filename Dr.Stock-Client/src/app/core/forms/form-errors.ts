import { AbstractControl, FormGroup } from '@angular/forms';
import { fieldErrors } from '../api/api-error';

/** El error se pinta solo después de que la persona pasó por el campo (al salir de él o al enviar). */
export function shouldShowError(control: AbstractControl): boolean {
  return control.invalid && control.touched;
}

/** Traduce el primer error de validación de un control a un mensaje en español. */
export function controlErrorMessage(control: AbstractControl): string | null {
  const errors = control.errors;
  if (!errors) { return null; }

  if (errors['server']) { return String(errors['server']); }
  if (errors['required']) { return 'Este campo es obligatorio.'; }
  if (errors['email']) { return 'Escribe un correo válido, por ejemplo nombre@correo.com.'; }
  if (errors['minlength']) { return `Escribe al menos ${errors['minlength'].requiredLength} caracteres.`; }
  if (errors['maxlength']) { return `Usa como máximo ${errors['maxlength'].requiredLength} caracteres.`; }
  if (errors['integer']) { return 'Escribe un número entero, sin puntos ni decimales.'; }
  if (errors['min']) { return `El valor mínimo es ${errors['min'].min}.`; }
  if (errors['max']) { return `El valor máximo es ${errors['max'].max}.`; }
  if (errors['mismatch']) { return 'Las contraseñas no coinciden.'; }
  return 'Revisa este campo.';
}

/**
 * Lleva a los campos los errores que devolvió el servidor (400 con
 * `fieldErrors`). Devuelve si pudo ubicar alguno, para decidir si además hace
 * falta un mensaje general.
 *
 * `prefix` sirve cuando el formulario es una parte del cuerpo enviado: con
 * `'customer.'`, el error de `customer.email` va al campo `email`.
 */
export function applyServerErrors(form: FormGroup, error: unknown, prefix = ''): boolean {
  let applied = false;

  for (const { field, message } of fieldErrors(error)) {
    if (!field.startsWith(prefix)) { continue; }
    const control = form.get(field.slice(prefix.length));
    if (!control) { continue; }
    control.setErrors({ ...control.errors, server: message });
    control.markAsTouched();
    applied = true;
  }

  return applied;
}
