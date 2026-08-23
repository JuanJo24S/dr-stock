import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../service/auth.service';

/** Mismo mínimo que valida el servidor. */
const MIN_LENGTH = 8;

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './change-password.component.html',
})
export class ChangePasswordComponent {

  @Output() closed = new EventEmitter<void>();

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';

  showPasswords = false;
  isSaving = false;
  done = false;

  errorMessage: string | null = null;

  constructor(private authService: AuthService) {}

  get userName(): string {
    return this.authService.getUserName();
  }

  /** Se valida en el cliente para dar respuesta inmediata; el servidor repite las mismas reglas. */
  get validationError(): string | null {
    if (!this.currentPassword) { return 'Escribe tu contraseña actual'; }
    if (this.newPassword.trim().length < MIN_LENGTH) {
      return `La nueva contraseña debe tener al menos ${MIN_LENGTH} caracteres`;
    }
    if (this.newPassword === this.currentPassword) {
      return 'La nueva contraseña debe ser distinta de la actual';
    }
    if (this.newPassword !== this.confirmPassword) { return 'Las contraseñas no coinciden'; }

    return null;
  }

  save(): void {
    this.errorMessage = this.validationError;
    if (this.errorMessage) { return; }

    this.isSaving = true;

    this.authService.changeOwnPassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.isSaving = false;
        this.done = true;
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;

        // El servidor responde 400 con el motivo; solo si no lo trae se
        // recurre a un mensaje genérico.
        this.errorMessage = error.error?.message
          ?? 'No se pudo cambiar la contraseña. Inténtalo de nuevo.';
      },
    });
  }

  close(): void {
    this.closed.emit();
  }

  toggleVisibility(): void {
    this.showPasswords = !this.showPasswords;
  }
}
