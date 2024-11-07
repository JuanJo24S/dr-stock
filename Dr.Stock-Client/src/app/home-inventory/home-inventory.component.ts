import { Product } from './../model/product.interface';
import { FormsModule } from '@angular/forms';
import { ProductsService } from './../service/products.service';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from '../service/auth.service';
import { User } from '../model/user.interface';

@Component({
  selector: 'app-home-inventory',
  standalone: true,
  imports: [FormsModule, CommonModule, NgxPaginationModule],
  templateUrl: './home-inventory.component.html',
  styleUrls: ['./home-inventory.component.css'],
})
export default class HomeInventoryComponent implements OnInit {

  // Variables for products
  id: number | null = null;
  name: string = '';
  description: string = '';
  price: number = 0;
  stockAmount: number | null = null;
  category: string = '';
  provider: string = '';

  // Variable for paginate
  p: number = 1;

  // Variable for searching for products
  search = '';

  // Array for list of products
  productsList: any[] = [];

  editProductCheck: boolean = false;

  isInputFocused: boolean = false;

  filteredProducts: any[] = [];

  suggestedPriceModal: boolean = false;

  role: string = '';

  unitCost: number | null = null;

  benefitMargin: number | null = null;

  // Variable para mostrar el modal de confirmación
  confirmModal: boolean = false;
  productIdToDelete: number | null = null;  // Almacena el ID del producto a eliminar


  constructor(private productsService: ProductsService, private authService: AuthService) {}


  // Método para abrir el modal de confirmación
  openConfirmModal(id: number) {
    this.productIdToDelete = id;
    this.confirmModal = true;
  }

  // Método para cerrar el modal
  closeConfirmModal() {
    this.confirmModal = false;
    this.productIdToDelete = null;
  }

  // Método para confirmar la eliminación
  confirmDelete() {
    if (this.productIdToDelete !== null) {
      this.deleteProduct(this.productIdToDelete);
      this.closeConfirmModal();  // Cierra el modal después de eliminar
    }
  }


  //

  sendSuggestedPrice(){

    if(this.unitCost === null || this.benefitMargin === null) { return; }

    this.price = this.calculateSuggestedPrice(this.unitCost, this.benefitMargin);
    this.closeSuggestionModal();
  }


  openSuggestionModal(){
    this.suggestedPriceModal = true;
  }

  closeSuggestionModal(){
    this.suggestedPriceModal = false;
    this.unitCost = null;
    this.benefitMargin = null;
  }

  // Método para filtrar productos a medida que el usuario escribe
  filterProducts() {
    const query = this.search.toLowerCase();
    this.filteredProducts = this.productsList.filter(
      (product) =>
        product.id.toString().includes(query) ||
        product.name.toLowerCase().includes(query)
    );
  }

  // Method to get products
  loadProducts() {
    this.productsService.list().subscribe({
      next: (products: Product[]) => {
        this.productsList = products;
        this.id = this.productsList.length + 1;
        console.log('Productos obtenidos:', this.productsList); // Imprimir los productos en la consola
      },
      error: (error) => {
        console.error('Error al obtener productos:', error); // Manejo de errores
      },
    });
  }

  createProduct() {
    const product: any = this.buildProduct();
    this.productsService.createProduct(product).subscribe({
      next: (response) => {
        console.log('Producto creado exitosamente', this.name, response);
        this.loadProducts(); // Recargar la lista de productos
        this.clearFields(); // Limpia los campos después de crear el producto
      },
      error: (error) => {
        console.error('Error al crear el producto', error);
      },
    });
  }

  updateProduct() {
    if (this.id === null) {
      console.error(
        'No se ha seleccionado un producto para actualizar',
        console.log(this.id, this.search)
      );
      return;
    }

    const product: Product = this.updatingProduct(); // Asegúrate de construir el producto correctamente
    this.productsService.updateProduct(this.id, product).subscribe({
      next: (response) => {
        console.log('Producto actualizado exitosamente', response);
        this.loadProducts(); // Recargar la lista de productos
        this.clearFields(); // Limpia los campos después de actualizar el producto
      },
      error: (error) => {
        console.error('Error al actualizar el producto', error);
      },
    });
  }

  deleteProduct(id: number | null) {
    if (id === null) {
      console.error('No se ha seleccionado un producto para eliminar');
      return;
    }


    this.productsService.deleteProduct(id).subscribe({
      next: () => {
        console.log('Producto eliminado exitosamente', id);
        this.loadProducts(); // Recargar la lista de productos
      },
      error: (error) => {
        console.error('Error al eliminar el producto', id, error);
      },
    });
  }

  conditionalProduct() {
    if (this.editProductCheck) {
      this.updateProduct();
    } else {
      this.createProduct();
    }
  }

  // Método para seleccionar un producto
  selectProduct(product: any) {
    this.id = product.id;
    this.name = product.name;
    this.description = product.description;
    this.price = product.price;
    this.stockAmount = product.stockAmount;
    this.category = product.category;
    this.provider = product.provider;
    this.isInputFocused = false;
  }

  // Method to confirm delete product

  toggleEdit() {
    this.editProductCheck = !this.editProductCheck;
    if (!this.editProductCheck) {
      this.clearFields();
    }
  }

  clearFields() {
    this.search = '';
    this.id = this.id;
    this.name = '';
    this.description = '';
    this.price = 0;
    this.stockAmount = null;
    this.category = '';
    this.provider = '';
    this.editProductCheck = false;
  }

 // Método para obtener datos del usuario
 getUserData() {
  const userId = this.authService.getId();
  if (userId === null) {
    console.warn('No user ID found');
    return;
  }

  this.authService.getUserById(userId).subscribe({
    next: (userData: User) => {
      this.userBuilder(userData);
    },
    error: (error) => {
      console.error('Error al obtener datos del usuario', error);
    },
  })

}

private calculateSuggestedPrice(cost: number, margin: number): number {
  return Math.round(cost / (1-(margin/100)));
}




ngOnInit(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    this.id = parseInt(localStorage.getItem('userId') || '0', 10);
    this.role = localStorage.getItem('userRole') || '';

    // Si no hay ID, llama a getUserData
    if (!this.id) {
      this.getUserData();
    }
  } else {
    console.warn('localStorage no está disponible.');
  }

  this.loadProducts();
  this.clearFields();
}


  private userBuilder(user: User): void {
    this.id = user.id ?? null;
    this.role = user.role ?? '-';

    // Guardar en localStorage
    localStorage.setItem('userId', this.id?.toString() || '');
    localStorage.setItem('userRole', this.role);
  }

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
      throw new Error("No se puede actualizar un producto sin ID.");
    }

    return {
      id: this.id, // Aquí se asegura que 'id' sea un número válido
      name: this.name,
      description: this.description,
      price: this.price,
      stockAmount: this.stockAmount,
      category: this.category,
      provider: this.provider,
    };
  }

}
