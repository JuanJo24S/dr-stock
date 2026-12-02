import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NewUserInput, UserAccount, UserInput } from '../models/user';

/** Gestión de cuentas. Todo el recurso es solo para administradores. */
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  list(): Observable<UserAccount[]> {
    return this.http.get<UserAccount[]>(this.url);
  }

  create(user: NewUserInput): Observable<UserAccount> {
    return this.http.post<UserAccount>(this.url, user);
  }

  update(id: number, user: UserInput): Observable<UserAccount> {
    return this.http.put<UserAccount>(`${this.url}/${id}`, user);
  }

  /** Asigna una contraseña temporal: la persona deberá cambiarla al ingresar. */
  resetPassword(id: number, password: string): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/password`, { password });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
