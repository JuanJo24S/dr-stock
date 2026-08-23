import { LoginResponse, User } from '../model/user.interface';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError, tap } from 'rxjs';
import { environment } from '../../environments/environment';

/** Claves de la sesión en `localStorage`. Solo este servicio las conoce. */
const TOKEN_KEY = 'authToken';
const USER_ID_KEY = 'userId';
const USER_NAME_KEY = 'userName';
const USER_ROLE_KEY = 'userRole';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private authUrl = `${environment.apiUrl}/auth`;

  // Login method, make the request to the backend
  login(account: User) {
    return this.http.post<LoginResponse>(`${this.authUrl}/logIn`, account).pipe(
      tap((response) => {
        this.setSession(response);
      }),
      catchError((error) => {
        console.error('Login error', error);
        return throwError(error);
      })
    );
  }

  // Sing up method, make the request to the backend
  createAccount(user: User) {
    return this.http.post<User>(`${this.authUrl}/create`, user).pipe(
      catchError((error) => {
        console.error('Creación de cuenta error', error);
        return throwError(error);
      })
    );
  }

  changePassword(id: number, user: User) {
    return this.http.put<User>(`${this.authUrl}/changePassword/${id}`, user);
  }

  /**
   * Cambia la contraseña de la cuenta en sesión. No lleva id: el servidor la
   * identifica por el token, así que nadie puede cambiar la de otra persona.
   */
  changeOwnPassword(currentPassword: string, newPassword: string) {
    return this.http.put<{ message: string }>(
      `${this.authUrl}/changeMyPassword`,
      { currentPassword, newPassword }
    );
  }

  logOut() {
    if (this.hasStorage()) {
      localStorage.clear();
    }
  }

  // ---------- Sesión ----------
  // Única fuente de verdad de los datos del usuario en sesión: los
  // componentes leen de aquí en vez de tocar `localStorage` directamente.

  getToken(): string | null {
    return this.read(TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getId(): number | null {
    const id = this.read(USER_ID_KEY);
    return id ? +id : null;
  }

  getUserName(): string {
    return this.read(USER_NAME_KEY) ?? '';
  }

  getRole(): string {
    return this.read(USER_ROLE_KEY) ?? '';
  }

  isAdmin(): boolean {
    return this.getRole() === 'Admin';
  }

  private setSession(response: LoginResponse) {
    if (!this.hasStorage()) { return; }

    localStorage.setItem(TOKEN_KEY, response.token);
    localStorage.setItem(USER_ID_KEY, response.id.toString());
    localStorage.setItem(USER_NAME_KEY, response.userName);
    localStorage.setItem(USER_ROLE_KEY, response.role);
  }

  private read(key: string): string | null {
    return this.hasStorage() ? localStorage.getItem(key) : null;
  }

  private hasStorage(): boolean {
    return typeof window !== 'undefined' && !!window.localStorage;
  }
}
