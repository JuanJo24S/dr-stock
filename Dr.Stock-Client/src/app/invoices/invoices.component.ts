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

  selectedProductTemp: Product | null = null; // Para almacenar temporalmente el producto seleccionado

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
  price: number = 0;
  totalPriceUnity: number = 0;
  total: number = 0;
  invoiceDate: Date = new Date();

  constructor(
    private productsService: ProductsService,
    private invoiceService: InvoiceService
  ) {}

  getTotalPriceUnity(product: Product): number {
      return product.price * (this.cant || 0); // Calcula el total por unidad (precio * cantidad)
  }

  calculateTotal(): void {
    this.total = this.selectedProduct.reduce(
      (sum, product) => sum + product.totalPriceUnity,
      0
    );
  }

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


  selectProduct(product: Product) {
    this.selectedProductTemp = product; // Guarda el producto seleccionado temporalmente
    this.search = `${product.id} - ${product.name}`;
    this.productName = product.name; // Guarda el nombre del producto en el campo de búsqueda
    this.isInputFocused = false; // Cierra la lista de autocompletar
    console.log('Product selected:', this.selectedProductTemp);
}

// Agrega este método para manejar el evento del botón "Agregar"
addProduct() {
  if (this.selectedProductTemp) {
      const newProductInvoice = this.dataInvoice(this.selectedProductTemp);
      this.selectedProduct.push(newProductInvoice); // Agrega el producto a la lista de productos seleccionados
      this.calculateTotal(); // Recalcula el total de la factura
      // Reinicia el valor de cantidad y el producto seleccionado temporalmente
      this.cant = null;
      this.search = '';
      this.selectedProductTemp = null; // Limpia el producto temporal
      this.productName = ''; // Limpia el campo de búsqueda
  }
}

removeProduct(product: Product) {
  // Filtra el producto que se desea eliminar de la lista seleccionada
  this.selectedProduct = this.selectedProduct.filter(
    (p) => p.id !== product.id
  );
  // Recalcula el total después de eliminar el producto
  this.calculateTotal();
}




  // Lifecycle hook to load products on initialization
  ngOnInit(): void {
    this.loadProducts();
  }

  // Prepares invoice data for submission
  private dataInvoice(product: Product): Invoice {
    return {
      id: product.id,
      productName: product.name || '',
      price: product.price,
      cant: this.cant || 0, // Mantiene la cantidad seleccionada en el momento de agregar
      total: product.price * (this.cant || 0),
      totalPriceUnity: this.getTotalPriceUnity(product),
      invoiceDate: new Date(),
    };
  }


}
