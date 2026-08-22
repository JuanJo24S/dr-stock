import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Business } from '../model/business.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BusinessService {

  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/business`;

  getBusiness() {
    return this.http.get<Business>(this.apiUrl);
  }

  updateBusiness(business: Business) {
    return this.http.put<Business>(`${this.apiUrl}/update`, business);
  }

  createBusiness(business: Business) {
    return this.http.post<Business>(`${this.apiUrl}/create`, business);
  }

  constructor() { }
}
