import { Product } from './../model/product.interface';
import { FormsModule } from '@angular/forms';
import { ProductsService } from './../service/products.service';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxPaginationModule } from 'ngx-pagination';

@Component({
  selector: 'app-home-inventory',
  standalone: true,
  imports: [FormsModule, CommonModule, NgxPaginationModule],
  templateUrl: './home-inventory.component.html',
  styleUrl: './home-inventory.component.css',
})
export default class HomeInventoryComponent implements OnInit {

  //Variables for products
  id: number | null = null;
  name: string = '';
  description: string = '';
  price: number | null = null;
  stockAmount: number | null = null;
  category: string = '';
  provider: string = '';

  // Variable for paginate
  p: number = 1;

  //variable for searching for products
  search = '';

  // Array for list of products
  productsList: any[] = [];

  selectedProduct: any = null;

  editProductCheck: boolean = false;

  filteredProducts: any[] = [];

  constructor(private productsService: ProductsService) {}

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
  }

  // Method to confirm delete product
  confirmDelete(id: number) {
    if (confirm("¿Estás seguro de que deseas eliminar este producto?")) {
      this.deleteProduct(id);
    }
  }


  toggleEdit() {
    this.editProductCheck = !this.editProductCheck;
    if (!this.editProductCheck) {
      this.clearFields();
    }
  }

  clearFields(){
    this.search = '';
    this.id = null;
    this.name = '';
    this.description = '';
    this.price = null;
    this.stockAmount = null;
    this.category = '';
    this.provider = '';
    this.editProductCheck = false;
  }

  ngOnInit(): void {
    this.loadProducts();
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
