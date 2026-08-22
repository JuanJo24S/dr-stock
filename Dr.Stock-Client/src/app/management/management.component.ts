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

  /** Umbral a partir del cual un producto se considera con stock bajo. */
  readonly LOW_STOCK_THRESHOLD = 40;

  /** Productos que requieren atención (stock bajo o agotado). */
  productsList: Product[] = [];

  isLoading = true;

  outOfStockCount = 0;
  lowStockCount = 0;
  /** Unidades que faltarían para llevar todo lo alertado al umbral. */
  unitsToRestock = 0;

  constructor(private productsService: ProductsService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        this.productsList = products
          .filter((product) => (product.stockAmount ?? 0) <= this.LOW_STOCK_THRESHOLD)
          // Los más críticos primero.
          .sort((a, b) => (a.stockAmount ?? 0) - (b.stockAmount ?? 0));

        this.recalculateStats();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.isLoading = false;
      },
    });
  }

  private recalculateStats(): void {
    this.outOfStockCount = this.productsList.filter(
      (product) => (product.stockAmount ?? 0) === 0
    ).length;

    this.lowStockCount = this.productsList.length - this.outOfStockCount;

    this.unitsToRestock = this.productsList.reduce(
      (sum, product) => sum + (this.LOW_STOCK_THRESHOLD - (product.stockAmount ?? 0)),
      0
    );
  }

  isOutOfStock(product: Product): boolean {
    return (product.stockAmount ?? 0) === 0;
  }
}
