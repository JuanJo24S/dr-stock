import { Product } from './../model/product.interface';
import { FormsModule } from '@angular/forms';
import { ProductsService } from './../service/products.service';
import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-home-inventory',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './home-inventory.component.html',
  styleUrl: './home-inventory.component.css'
})
export default class HomeInventoryComponent implements OnInit {
  //Variables for products
  id: number = 0;
  name: string = "";
  description: string = "";
  price: number = 0;
  category: string = "";
  provider: string = "";

  // Array for list of products
  productsList: any[] = [];

  constructor (private productsService: ProductsService) { }

  // Method to get products
  loadProducts(){
    this.productsService.list().subscribe({
      next: (products: any[]) => {
        this.productsList = products;
        console.log('Productos obtenidos:', this.productsList); // Imprimir los productos en la consola
      },
      error: (error) => {
        console.error('Error al obtener productos:', error); // Manejo de errores
      }
    })
  }

  createProduct(){
    const product: any = this.buildProduct();
    this.productsService.createProduct(product).subscribe({
      next: response => {
        console.log("Producto creado exitosamente", this.name, response);
      },
      error: (error) => {
      }
    });
  }

  updateProduct() {
    if (this.id === 0) {
        console.error("No se ha seleccionado un producto para actualizar");
        return;
    }

    const product: any = this.updatingProduct(); // Asegúrate de construir el producto correctamente
    this.productsService.updateProduct(this.id, product).subscribe({
        next: response => {
            console.log("Producto actualizado exitosamente", response);
            this.loadProducts(); // Recargar la lista de productos
        },
        error: (error) => {
            console.error("Error al actualizar el producto", error);
        }
    });
}



  ngOnInit(): void {
      this.loadProducts();
  }

  private buildProduct(): Product{
    return { name: this.name,
    description: this.description,
    price: this.price,
    category: this.category,
    provider: this.provider}
  }

  private updatingProduct(): Product{
    return { id: this.id,
    name: this.name,
    description: this.description,
    price: this.price,
    category: this.category,
    provider: this.provider}
  }

}
