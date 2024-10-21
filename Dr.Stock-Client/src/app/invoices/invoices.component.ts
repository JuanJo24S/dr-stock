import { Component, OnInit } from '@angular/core';
import { NgxPaginationModule } from 'ngx-pagination';
import { Product } from '../model/product.interface';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductsService } from '../service/products.service';
import { Invoice } from '../model/invoice.interface';
import { InvoiceService } from '../service/invoice.service';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [NgxPaginationModule, CommonModule, FormsModule],
  templateUrl: './invoices.component.html',
  styleUrl: './invoices.component.css',
})
export default class InvoicesComponent implements OnInit {
  // List of products for invoicing
  productsList: any[] = [];

  // Focus state of the search input
  isInputFocused: boolean = false;

  // Filtered list of products based on search query
  filteredProducts: any[] = [];

  // Invoice table data
  invoiceTable: any[] = [];

  // Search query for filtering products
  search = '';

  // Selected products for invoice
  selectedProduct: any[] = [];

  // Invoice reference number
  invoice: string = '';

  // Current page number for pagination
  p: number = 1;

  // Invoice data
  id: number | null = null;
  productName: string = '';
  cant: number | null = null;
  price: number | null = null;
  total: number = 0;
  invoiceDate: Date = new Date();

  constructor(
    private productsService: ProductsService,
    private invoiceService: InvoiceService
  ) {}

  // Filters products based on the search input
  filterProducts() {
    const query = this.search.toLowerCase();
    this.filteredProducts = this.productsList.filter(
      (product) =>
        product.id.toString().includes(query) ||
        product.name.toLowerCase().includes(query)
    );
  }

  // Loads the list of products from the service
  loadProducts() {
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        this.productsList = products;
        console.log('Products loaded:', this.productsList);
      },
      error: (error) => {
        console.error('Error loading products:', error);
      },
    });
  }

  // Marks the search input as focused
  onFocus() {
    this.isInputFocused = true;
  }

  selectProduct(invoice : Invoice) {
  this.selectedProduct.push(this.dataInvoice(invoice));
  this.search = invoice.productName;
  this.isInputFocused = false;
  }

  // Lifecycle hook to load products on initialization
  ngOnInit(): void {
    this.loadProducts();
  }

  // Prepares invoice data for submission
  private dataInvoice(product: Product): Invoice {
    return {
      id: product.id,
      productName: product.name || '', // Asegúrate de usar 'name' aquí
      price: product.price || 0,
      cant: this.cant, // Puedes ajustar la cantidad según tu lógica
      total: (product.price || 0) * 1, // Precio por cantidad (ajustar si es necesario)
      invoiceDate: new Date(), // La fecha actual
    };
  }

}
