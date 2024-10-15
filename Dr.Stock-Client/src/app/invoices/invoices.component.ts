import { Component, OnInit } from '@angular/core';
import { NgxPaginationModule } from 'ngx-pagination';
import { Product } from '../model/product.interface';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductsService } from '../service/products.service';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [NgxPaginationModule, CommonModule, FormsModule],
  templateUrl: './invoices.component.html',
  styleUrl: './invoices.component.css'
})
export default class InvoicesComponent implements OnInit {

  constructor(private productsService: ProductsService) {}

  productsList: any[] = [];

  p: number = 1;

  loadProducts() {
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        this.productsList = products;
        console.log('Productos obtenidos:', this.productsList); // Imprimir los productos en la consola
      },
      error: (error) => {
        console.error('Error al obtener productos:', error); // Manejo de errores
      },
    });
  }

  ngOnInit(): void {
      this.loadProducts();
  }

}
