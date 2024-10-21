import { HttpClient } from '@angular/common/http';
import { Invoice } from './../model/invoice.interface';
import { inject, Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {

  private http = inject(HttpClient);

  createInvoice(invoice: Invoice){
    return this.http.post<Invoice>('htttp://localhost:8080/api/invoice/create', invoice);
  }

  getInvoice(id: number){
    return this.http.get<Invoice>(`http://localhost:8080/api/invoice/${id}`);
  }

}
