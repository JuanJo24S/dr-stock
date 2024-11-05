import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Business } from '../model/business.interface';

@Injectable({
  providedIn: 'root'
})
export class BusinessService {

  private http = inject(HttpClient);

  getBusiness() {
    return this.http.get<Business>('http://localhost:8080/api/business'); // Replace with your API endpoint
  }

  updateBusiness(business: Business) {
    return this.http.put<Business>('http://localhost:8080/api/business/update', business);
  }

  createBusiness(business: Business) {
    return this.http.post<Business>('http://localhost:8080/api/business/create', business);
  }

  constructor() { }
}
