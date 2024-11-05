import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Product } from '../model/product.interface';

@Injectable({
  providedIn: 'root'
})
export class ProductsService {
  private http = inject(HttpClient);

  list() {
    return this.http.get<Product[]>('http://localhost:8080/api/product');
  }

  createProduct(product: any) {
    return this.http.post<Product>('http://localhost:8080/api/product/create', product);
  }

  updateProduct(id: number, product: Product) {
    return this.http.put<Product>(`http://localhost:8080/api/product/update/${id}`, product);
  }

  deleteProduct(id: number) {
    return this.http.delete<void>(`http://localhost:8080/api/product/delete/${id}`);
  }

  updateProducts(products: Product[]) {
    return this.http.put<void>('http://localhost:8080/api/product/update-batch', products);
  }




  constructor() { }
}
