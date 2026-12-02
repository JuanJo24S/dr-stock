import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NewSaleRequest, Sale } from '../models/sale';

@Injectable({ providedIn: 'root' })
export class SalesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/sales`;

  /**
   * Registra una venta. La clave de idempotencia hace que un reintento (doble
   * clic, red que se corta tras enviar) devuelva la misma venta en vez de
   * cobrar y descontar stock dos veces.
   */
  create(sale: NewSaleRequest, idempotencyKey: string): Observable<Sale> {
    const headers = new HttpHeaders({ 'Idempotency-Key': idempotencyKey });
    return this.http.post<Sale>(this.url, sale, { headers });
  }

  list(limit = 50): Observable<Sale[]> {
    return this.http.get<Sale[]>(this.url, { params: new HttpParams().set('limit', limit) });
  }

  get(id: number): Observable<Sale> {
    return this.http.get<Sale>(`${this.url}/${id}`);
  }
}
