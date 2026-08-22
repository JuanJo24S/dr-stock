import { HttpClient } from '@angular/common/http';
import { Invoice } from './../model/invoice.interface';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {

  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/invoice`;

  createInvoice(invoice: Invoice){
    return this.http.post<Invoice>(`${this.apiUrl}/create`, invoice);
  }

  getInvoice(id: number){
    return this.http.get<Invoice>(`${this.apiUrl}/${id}`);
  }

}
