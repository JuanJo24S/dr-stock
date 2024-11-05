import { Component, OnInit } from '@angular/core';
import { ProductsService } from '../service/products.service';
import { Product } from '../model/product.interface';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './management.component.html',
  styleUrl: './management.component.css',
})
export default class ManagementComponent implements OnInit {
  productsList: Product[] = []; // Lista de productos

  constructor(private productsService: ProductsService) {}

  loadProducts(): void {
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        // Filtra los productos con stock menor a 10
        this.productsList = products.filter(product => (product.stockAmount || 0) <= 40);
        console.log('Filtered products loaded:', this.productsList);
      },
      error: (error) => {
        console.error('Error loading products:', error);
      },
    });
  }

  ngOnInit(): void {
    this.loadProducts(); // Carga los productos al iniciar el componente
  }
}
