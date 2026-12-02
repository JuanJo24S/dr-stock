import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, Credentials, SessionUser } from '../models/user';
import { SessionService } from './session.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly url = `${environment.apiUrl}/auth`;

  login(credentials: Credentials): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.url}/login`, credentials)
      .pipe(tap((response) => this.session.start(response)));
  }

  me(): Observable<SessionUser> {
    return this.http.get<SessionUser>(`${this.url}/me`);
  }

  /**
   * Cambia la contraseña propia. El servidor revoca los tokens anteriores y
   * devuelve uno nuevo, que reemplaza al de la sesión.
   */
  changePassword(currentPassword: string, newPassword: string): Observable<AuthResponse> {
    return this.http
      .put<AuthResponse>(`${this.url}/password`, { currentPassword, newPassword })
      .pipe(tap((response) => this.session.start(response)));
  }

  logout(): void {
    this.session.clear();
  }
}
