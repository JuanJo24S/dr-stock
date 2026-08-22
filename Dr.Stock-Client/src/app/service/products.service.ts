import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Product } from '../model/product.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/product`;

  list() {
    return this.http.get<Product[]>(this.apiUrl);
  }

  createProduct(product: any) {
    return this.http.post<Product>(`${this.apiUrl}/create`, product);
  }

  updateProduct(id: number, product: Product) {
    return this.http.put<Product>(`${this.apiUrl}/update/${id}`, product);
  }

  deleteProduct(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/delete/${id}`);
  }

  updateProducts(products: Product[]) {
    return this.http.put<void>(`${this.apiUrl}/update-batch`, products);
  }




  constructor() { }
}
