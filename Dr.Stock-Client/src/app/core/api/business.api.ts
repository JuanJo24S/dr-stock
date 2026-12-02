import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Business } from '../models/business';

@Injectable({ providedIn: 'root' })
export class BusinessApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/business`;

  /**
   * Datos del negocio, o `null` si todavía no se configuraron (404). Cualquier
   * otro error se propaga: confundirlo con "sin configurar" invitaría a crear
   * el negocio de nuevo encima de los datos reales.
   */
  get(): Observable<Business | null> {
    return this.http.get<Business>(this.url).pipe(
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 404 ? of(null) : throwError(() => error)
      )
    );
  }

  /** Crea o actualiza: el negocio es un único registro. Solo administradores. */
  save(business: Business): Observable<Business> {
    return this.http.put<Business>(this.url, business);
  }
}
