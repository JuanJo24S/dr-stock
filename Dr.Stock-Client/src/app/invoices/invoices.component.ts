import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { NgxPaginationModule } from 'ngx-pagination';
import { Product } from '../model/product.interface';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductsService } from '../service/products.service';
import { Invoice } from '../model/invoice.interface';
import { Business } from '../model/business.interface';
import { BusinessService } from '../service/business.service';
import { InvoicePdfService } from '../service/invoice-pdf.service';


@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [NgxPaginationModule, CommonModule, FormsModule],
  templateUrl: './invoices.component.html',
  styleUrl: './invoices.component.css',
})
export default class InvoicesComponent implements OnInit {

  /** Umbral a partir del cual un producto se considera con stock bajo. */
  readonly LOW_STOCK_THRESHOLD = 40;

  selectedProductTemp: Product | null = null; // Para almacenar temporalmente el producto seleccionado

  // List of products for invoicing
  productsList: any[] = [];

  // Catálogo filtrable de la columna izquierda
  catalogSearch = '';
  visibleProducts: any[] = [];
  isLoading = true;

  // Focus state of the search input
  isInputFocused: boolean = false;

  // Filtered list of products based on search query | null
  filteredProducts: any[] = [];

  // Invoice table data
  invoiceTable: any[] = [];

  //Business data
  business: Business[] = [];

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
  cant: number | null = 1;
  price: number = 0;
  totalPriceUnity: number = 0;
  total: number = 0;
  invoiceDate: Date = new Date();

  //Client data
  clientName: string = '';
  clientPhone: number | null = null;
  clientEmail: string = '';
  clientCity: string = '';

  //Business data
  businessName: string = '';
  address: string = '';
  phone: string = '';
  city: string = '';
  state: string = '';

  productToInvoide:  Product[] = [];

  alertModal: boolean = false;  // Variable para controlar la visibilidad del modal
  alertMessage: string = '';

  constructor(
    private productsService: ProductsService, private businessService: BusinessService,
    private invoicePdfService: InvoicePdfService ) {}

    getBusiness() {
      this.businessService.getBusiness().subscribe({
        next: (business: Business) => {
          this.businessName = business.businessName;
          this.address = business.address;
          this.phone = business.phone;
          this.city = business.city;
          this.state = business.state; // Asigna el objeto recibido como un array de negocios
        },
        error: (err) => {
          console.error('Error al cargar los datos del negocio:', err);
        }
      });
    }


    openAlertModal(message: string): void {
      this.alertMessage = message;
      this.alertModal = true;
    }

    // Método para cerrar el modal
    closeAlertModal(): void {
      this.alertModal = false;
      this.alertMessage = '';  // Limpia el mensaje al cerrar el modal
    }

  getTotalPriceUnity(product: Product): number {
      return product.price * (this.cant || 1); // Calcula el total por unidad (precio * cantidad)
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
    this.isLoading = true;
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        this.productsList = products;
        this.applyCatalogFilter();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.isLoading = false;
      },
    });
  }

  /** Filtra el catálogo por id, nombre o categoría. */
  applyCatalogFilter() {
    const query = this.catalogSearch.trim().toLowerCase();

    this.visibleProducts = !query
      ? [...this.productsList]
      : this.productsList.filter((product) =>
          product.id?.toString().includes(query) ||
          product.name?.toLowerCase().includes(query) ||
          product.category?.toLowerCase().includes(query)
        );
  }

  clearCatalogSearch() {
    this.catalogSearch = '';
    this.applyCatalogFilter();
  }

  /** Estado de stock, usado para el color y la etiqueta del indicador. */
  stockState(stock: number | null | undefined): 'out' | 'low' | 'ok' {
    const value = stock ?? 0;
    if (value === 0) return 'out';
    if (value <= this.LOW_STOCK_THRESHOLD) return 'low';
    return 'ok';
  }

  /** Cantidad total de unidades en el carrito. */
  get totalUnits(): number {
    return this.selectedProduct.reduce((sum, product) => sum + (product.cant || 0), 0);
  }

  selectProduct(product: Product) {
    this.selectedProductTemp = product; // Guarda el producto seleccionado temporalmente
    this.search = `${product.id} - ${product.name}`;
    this.productName = product.name; // Guarda el nombre del producto en el campo de búsqueda
    this.isInputFocused = false; // Cierra la lista de autocompletar
    console.log('Product selected:', this.selectedProductTemp);
}

// Agrega el producto seleccionado al carrito.
addProduct() {

  if (!this.selectedProductTemp) {
    return this.openAlertModal('Selecciona un producto del catálogo antes de agregarlo.');
  }

  const stock = this.selectedProductTemp.stockAmount ?? 0;

  if (stock === 0) {
    return this.openAlertModal('Este producto no tiene stock disponible.');
  }

  if (this.cant === null || this.cant <= 0) {
    return this.openAlertModal('La cantidad debe ser mayor a 0.');
  }

  // Si el producto ya está en el carrito se acumula la cantidad en la misma
  // línea: dos filas con el mismo id romperían el `track` de la tabla.
  const existing = this.selectedProduct.find((item) => item.id === this.selectedProductTemp!.id);
  const alreadyInCart = existing?.cant ?? 0;

  if (stock < alreadyInCart + this.cant) {
    return this.openAlertModal(
      `No hay stock suficiente. Disponible: ${stock}, ya en el carrito: ${alreadyInCart}.`
    );
  }

  if (existing) {
    existing.cant += this.cant;
    existing.total = existing.price * existing.cant;
    existing.totalPriceUnity = existing.price * existing.cant;
  } else {
    this.selectedProduct.push(this.dataInvoice(this.selectedProductTemp));
  }

  this.calculateTotal();

  // Reinicia la selección para la siguiente carga.
  this.cant = 1;
  this.search = '';
  this.selectedProductTemp = null;
  this.productName = '';
}



removeProduct(product: Product) {
  // Filtra el producto que se desea eliminar de la lista seleccionada
  this.selectedProduct = this.selectedProduct.filter(
    (p) => p.id !== product.id
  );
  // Recalcula el total después de eliminar el producto
  this.calculateTotal();
}

updateInventoryAfterSale() {
  const updates: Product[] = [];

  this.selectedProduct.forEach((soldProduct) => {
    const inventoryProduct = this.productsList.find(product => product.id === soldProduct.id);

    if (!inventoryProduct) { return; }

    // La cantidad vendida se lee de la propia línea del carrito. Antes venía
    // de un array paralelo que se desincronizaba al quitar productos.
    const quantitySold = soldProduct.cant ?? 0;

    // Se arma una copia con el stock descontado en vez de mutar la lista
    // local: así la vista nunca muestra un descuento que el servidor no
    // llegó a confirmar.
    updates.push({
      ...inventoryProduct,
      stockAmount: Math.max(0, (inventoryProduct.stockAmount || 0) - quantitySold),
    });
  });

  if (!updates.length) { return; }

  forkJoin(updates.map(product => this.productsService.updateProduct(product.id || 0, product)))
    .subscribe({
      // En ambos casos se recarga desde el backend, de modo que el inventario
      // en pantalla siempre refleje lo que quedó realmente guardado.
      next: () => this.loadProducts(),
      error: (error) => {
        console.error('Error al descontar stock tras la venta', error);
        this.openAlertModal(
          'La venta se generó, pero el stock no se actualizó por completo. Revisa el inventario.'
        );
        this.loadProducts();
      },
    });
}





  // Lifecycle hook to load products on initialization
  ngOnInit(): void {
    this.loadProducts();
    this.getBusiness();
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

  clearFinalFields(){
    this.clientName = '';
    this.clientPhone = null;
    this.clientEmail = '';
    this.clientCity = '';

    this.selectedProduct = [];
    this.total = 0;
    this.selectedProductTemp = null;
    this.cant = 1;
    this.search = '';
  }

  isEmptyList(): boolean {
    return !this.selectedProduct || this.selectedProduct.length === 0;
  }

  generateInvoicePDF(): void {
    const business: Business = {
      businessName: this.businessName,
      address: this.address,
      phone: this.phone,
      city: this.city,
      state: this.state,
    };

    this.invoicePdfService.generate(
      business,
      { name: this.clientName, phone: this.clientPhone, email: this.clientEmail, city: this.clientCity },
      this.selectedProduct,
      this.total
    );

    this.updateInventoryAfterSale();
    this.clearFinalFields();
  }

}
