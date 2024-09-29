import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Product } from '../model/product.interface';
import { catchError, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProductsService {
  private http = inject(HttpClient);

  list() {
    return this.http.get<Product[]>('http://localhost:8080/api/product');
  }

  createProduct(product: any) {
    return this.http.post<Product>('http://localhost:8080/api/product/create', product).pipe(
          catchError((error) => {
              console.error('Creación de producto error', error);
              return throwError(error);
          })
      );

    }

    updateProduct(id: number, product: Product) {
      return this.http.put<Product>(`http://localhost:8080/api/product/update/${id}`, product).pipe(
          catchError((error) => {
              console.error('Error al actualizar el producto', error);
              return throwError(error);
          })
      );
  }




  constructor() { }
}
