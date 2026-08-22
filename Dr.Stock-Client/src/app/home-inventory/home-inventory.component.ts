import { Product } from './../model/product.interface';
import { FormsModule } from '@angular/forms';
import { ProductsService } from './../service/products.service';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from '../service/auth.service';

type StockState = 'out' | 'low' | 'ok';

@Component({
  selector: 'app-home-inventory',
  standalone: true,
  imports: [FormsModule, CommonModule, NgxPaginationModule],
  templateUrl: './home-inventory.component.html',
  styleUrls: ['./home-inventory.component.css'],
})
export default class HomeInventoryComponent implements OnInit {

  /** Umbral a partir del cual un producto se considera con stock bajo. */
  readonly LOW_STOCK_THRESHOLD = 40;

  // Campos del formulario de producto
  id: number | null = null;
  name: string = '';
  description: string = '';
  price: number = 0;
  stockAmount: number | null = null;
  category: string = '';
  provider: string = '';

  // Paginación
  p: number = 1;
  readonly pageSize = 12;

  // Búsqueda del autocompletado dentro del modal
  search = '';
  filteredProducts: Product[] = [];
  isInputFocused: boolean = false;

  // Búsqueda de la tabla principal
  tableSearch = '';
  productsList: Product[] = [];
  visibleProducts: Product[] = [];
  isLoading = true;

  // Indicadores del encabezado
  totalProducts = 0;
  inventoryValue = 0;
  lowStockCount = 0;
  outOfStockCount = 0;

  // Datos del usuario en sesión
  userId: number | null = null;
  role: string = '';

  // Modales
  editProductCheck: boolean = false;
  showProductModal: boolean = false;
  suggestedPriceModal: boolean = false;
  confirmModal: boolean = false;
  productIdToDelete: number | null = null;

  // Calculadora de precio sugerido
  unitCost: number | null = null;
  benefitMargin: number | null = null;

  constructor(private productsService: ProductsService, private authService: AuthService) {}

  ngOnInit(): void {
    // El rol decide si se muestran las acciones de administrador.
    this.userId = this.authService.getId();
    this.role = this.authService.getRole();

    this.loadProducts();
  }

  // ---------- Carga y derivados ----------

  loadProducts() {
    this.isLoading = true;
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        this.productsList = products;
        this.applyTableFilter();
        this.recalculateStats();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error al obtener productos:', error);
        this.isLoading = false;
      },
    });
  }

  /** Filtra la tabla por id, nombre, categoría o proveedor. */
  applyTableFilter() {
    const query = this.tableSearch.trim().toLowerCase();

    this.visibleProducts = !query
      ? [...this.productsList]
      : this.productsList.filter((product) =>
          product.id?.toString().includes(query) ||
          product.name?.toLowerCase().includes(query) ||
          product.category?.toLowerCase().includes(query) ||
          product.provider?.toLowerCase().includes(query)
        );

    this.p = 1;
  }

  clearTableSearch() {
    this.tableSearch = '';
    this.applyTableFilter();
  }

  private recalculateStats() {
    this.totalProducts = this.productsList.length;

    this.inventoryValue = this.productsList.reduce(
      (sum, product) => sum + (product.price || 0) * (product.stockAmount || 0),
      0
    );

    this.lowStockCount = this.productsList.filter(
      (product) => this.stockState(product.stockAmount) === 'low'
    ).length;

    this.outOfStockCount = this.productsList.filter(
      (product) => this.stockState(product.stockAmount) === 'out'
    ).length;
  }

  /** Estado de stock de un producto, usado para el color y la etiqueta. */
  stockState(stock: number | null | undefined): StockState {
    const value = stock ?? 0;
    if (value === 0) return 'out';
    if (value <= this.LOW_STOCK_THRESHOLD) return 'low';
    return 'ok';
  }

  // ---------- Modal de producto ----------

  openCreateModal() {
    this.clearFields();
    this.editProductCheck = false;
    this.showProductModal = true;
  }

  openEditModal(product: Product) {
    this.selectProduct(product);
    this.editProductCheck = true;
    this.showProductModal = true;
  }

  closeProductModal() {
    this.showProductModal = false;
    this.clearFields();
  }

  conditionalProduct() {
    if (this.editProductCheck) {
      this.updateProduct();
    } else {
      this.createProduct();
    }
  }

  createProduct() {
    const product: Product = this.buildProduct();
    this.productsService.createProduct(product).subscribe({
      next: () => {
        this.loadProducts();
        this.closeProductModal();
      },
      error: (error) => {
        console.error('Error al crear el producto', error);
      },
    });
  }

  updateProduct() {
    if (this.id === null) {
      console.error('No se ha seleccionado un producto para actualizar');
      return;
    }

    const product: Product = this.updatingProduct();
    this.productsService.updateProduct(this.id, product).subscribe({
      next: () => {
        this.loadProducts();
        this.closeProductModal();
      },
      error: (error) => {
        console.error('Error al actualizar el producto', error);
      },
    });
  }

  /** Carga un producto en el formulario del modal. */
  selectProduct(product: Product) {
    this.id = product.id ?? null;
    this.name = product.name;
    this.description = product.description ?? '';
    this.price = product.price;
    this.stockAmount = product.stockAmount;
    this.category = product.category ?? '';
    this.provider = product.provider ?? '';
    this.search = `${product.id} - ${product.name}`;
    this.isInputFocused = false;
  }

  /** Autocompletado del buscador dentro del modal de edición. */
  filterProducts() {
    const query = this.search.toLowerCase();
    this.filteredProducts = this.productsList.filter(
      (product) =>
        product.id?.toString().includes(query) ||
        product.name.toLowerCase().includes(query)
    );
  }

  clearFields() {
    this.search = '';
    this.id = null;
    this.name = '';
    this.description = '';
    this.price = 0;
    this.stockAmount = null;
    this.category = '';
    this.provider = '';
    this.editProductCheck = false;
    this.isInputFocused = false;
  }

  // ---------- Eliminación ----------

  openConfirmModal(id: number | null | undefined) {
    this.productIdToDelete = id ?? null;
    this.confirmModal = true;
  }

  closeConfirmModal() {
    this.confirmModal = false;
    this.productIdToDelete = null;
  }

  confirmDelete() {
    if (this.productIdToDelete !== null) {
      this.deleteProduct(this.productIdToDelete);
      this.closeConfirmModal();
    }
  }

  deleteProduct(id: number | null) {
    if (id === null) {
      console.error('No se ha seleccionado un producto para eliminar');
      return;
    }

    this.productsService.deleteProduct(id).subscribe({
      next: () => {
        this.loadProducts();
      },
      error: (error) => {
        console.error('Error al eliminar el producto', id, error);
      },
    });
  }

  // ---------- Precio sugerido ----------

  openSuggestionModal() {
    this.suggestedPriceModal = true;
  }

  closeSuggestionModal() {
    this.suggestedPriceModal = false;
    this.unitCost = null;
    this.benefitMargin = null;
  }

  sendSuggestedPrice() {
    if (this.unitCost === null || this.benefitMargin === null) { return; }

    this.price = this.calculateSuggestedPrice(this.unitCost, this.benefitMargin);
    this.closeSuggestionModal();
  }

  private calculateSuggestedPrice(cost: number, margin: number): number {
    return Math.round(cost / (1 - (margin / 100)));
  }

  // ---------- Constructores de payload ----------

  private buildProduct(): Product {
    return {
      name: this.name,
      description: this.description,
      price: this.price,
      stockAmount: this.stockAmount,
      category: this.category,
      provider: this.provider,
    };
  }

  private updatingProduct(): Product {
    if (this.id === null) {
      throw new Error('No se puede actualizar un producto sin ID.');
    }

    return {
      id: this.id,
      name: this.name,
      description: this.description,
      price: this.price,
      stockAmount: this.stockAmount,
      category: this.category,
      provider: this.provider,
    };
  }
}
