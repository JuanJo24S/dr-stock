import { Component, OnInit } from '@angular/core';
import { NgxPaginationModule } from 'ngx-pagination';
import { Product } from '../model/product.interface';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductsService } from '../service/products.service';
import { Invoice } from '../model/invoice.interface';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Business } from '../model/business.interface';
import { BusinessService } from '../service/business.service';


@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [NgxPaginationModule, CommonModule, FormsModule],
  templateUrl: './invoices.component.html',
  styleUrl: './invoices.component.css',
})
export default class InvoicesComponent implements OnInit {

  selectedProductTemp: Product | null = null; // Para almacenar temporalmente el producto seleccionado

  cantCounterArray: number[] = [];

  // List of products for invoicing
  productsList: any[] = [];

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
    private productsService: ProductsService, private businessService: BusinessService ) {}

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

  selectProduct(product: Product) {
    this.selectedProductTemp = product; // Guarda el producto seleccionado temporalmente
    this.search = `${product.id} - ${product.name}`;
    this.productName = product.name; // Guarda el nombre del producto en el campo de búsqueda
    this.isInputFocused = false; // Cierra la lista de autocompletar
    console.log('Product selected:', this.selectedProductTemp);
}

// Agrega este método para manejar el evento del botón "Agregar"
addProduct() {

  if (this.selectedProductTemp?.stockAmount === null) {return}


  if (!this.selectedProductTemp) {
    return this.openAlertModal('Producto no seleccionado'); return
  }

  if (this.selectedProductTemp.stockAmount === 0) {
    return this.openAlertModal("Este producto no tiene stock disponible.");
  }

  if (this.cant === null || this.cant <= 0) {
    return this.openAlertModal("La cantidad debe ser mayor a 0");
  }

  if (this.selectedProductTemp.stockAmount < this.cant) {
    return this.openAlertModal("No hay stock suficiente para este producto");
  }

  console.log("Cantidad en stock:", this.selectedProductTemp.stockAmount);

  const newProductInvoice = this.dataInvoice(this.selectedProductTemp);
  this.selectedProduct.push(newProductInvoice); // Agrega el producto a la lista de productos seleccionados
  this.cantCounterArray.push(newProductInvoice.cant); // Agrega la cantidad al contador de cantidades
  this.calculateTotal(); // Recalcula el total de la factura

  // Reinicia el valor de cantidad y el producto seleccionado temporalmente
  this.cant = 1;
  this.search = '';
  this.selectedProductTemp = null; // Limpia el producto temporal
  this.productName = ''; // Limpia el campo de búsqueda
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
  const productosActualizados: Product[] = []; // Almacena solo los productos que necesitan actualización

  this.selectedProduct.forEach((soldProduct, index) => {
    // Encuentra el producto en el inventario
    const inventoryProduct = this.productsList.find(product => product.id === soldProduct.id) as Product;

    // Si el producto existe en el inventario y el índice es válido
    if (inventoryProduct && this.cantCounterArray[index] !== undefined) {
      const quantitySold = this.cantCounterArray[index];

      // Resta la cantidad vendida del inventario
      inventoryProduct.stockAmount = (inventoryProduct.stockAmount || 0) - quantitySold;

      // Asegúrate de que la cantidad no sea negativa
      if (inventoryProduct.stockAmount < 0) {
        inventoryProduct.stockAmount = 0;
      }

      // Agrega el producto actualizado a la lista
      productosActualizados.push(inventoryProduct);

      // Muestra el cambio en la consola
      console.log(`Producto ${inventoryProduct.name}: cantidad restante en inventario es ${inventoryProduct.stockAmount}`);
    }
  });

  // Actualizar solo los productos modificados en la base de datos
  productosActualizados.forEach(product => {
    this.productsService.updateProduct(product.id || 0, product).subscribe(response => {
      console.log("Producto actualizado en la base de datos", response);
    });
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
  }

  isEmptyList(): boolean {
    return !this.selectedProduct || this.selectedProduct.length === 0;
  }

  generateInvoicePDF(): void {
    const doc = new jsPDF();

    // Título
    doc.setFontSize(18);
    doc.text('Recibo de venta', 80, 10);

    // Información de la empresa
    doc.setFontSize(12);
    const startY = 30; // Posición inicial en Y
    const offset = 10; // Espaciado entre líneas

    doc.text(`Empresa: ${this.businessName}`, 14, startY);
    doc.text(`Dirección: ${this.address}`, 14, startY + offset);
    doc.text(`Teléfono: ${this.phone}`, 14, startY + offset * 2);
    doc.text(`Ubicacion: ${this.city} - ${this.state} `, 14, startY + offset * 3);

    // Información del cliente
    const clientStartY = startY + offset * 5;
    doc.text('Datos del Cliente:', 14, clientStartY);
    doc.text(`Nombre: ${this.clientName || "N/A"}`, 14, clientStartY + offset);
    doc.text(`Teléfono: ${this.clientPhone ? this.clientPhone.toString() : 'N/A'}`, 140, clientStartY + offset);
    doc.text(`Email: ${this.clientEmail || 'N/A'}`, 14, clientStartY + offset * 2);
    doc.text(`Ciudad: ${this.clientCity || 'N/A'}`, 140, clientStartY + offset * 2);

    // Tabla de productos
    (doc as any).autoTable({
        head: [['#', 'Producto', 'Precio Unitario', 'Cantidad', 'Subtotal']],
        body: this.selectedProduct.map((product, index) => [
            index + 1,
            product.productName,
            this.formatCurrency(product.price),  // Formato correcto
            product.cant,
            this.formatCurrency(product.total)   // Formato correcto
        ]),
        startY: clientStartY + offset * 3 + 10, // Posición después de la información del cliente
        theme: 'striped',
        headStyles: { fillColor: [60, 141, 188] },
    });

    // Total
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.text(`Total: ${this.formatCurrency(this.total)}`, 14, finalY); // Usa el formato correcto

    // Convertir el PDF a Blob
    const pdfBlob = doc.output('blob');

    // Crear una URL temporal para el Blob y abrirla en una nueva pestaña
    const pdfURL = URL.createObjectURL(pdfBlob);
    window.open(pdfURL);

    // Actualizar inventario y limpiar campos
    this.updateInventoryAfterSale();
    this.clearFinalFields();
}





  // Método para formatear precios
  private formatCurrency(value: number): string {
      return new Intl.NumberFormat('es-ES', {
          style: 'currency',
          currency: 'EUR', // Puedes ajustar esto a 'USD' o a la moneda que necesites
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
      }).format(value).replace('€', '$'); // Reemplaza el símbolo del euro por el dólar
  }

}
