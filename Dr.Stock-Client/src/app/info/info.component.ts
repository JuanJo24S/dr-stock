import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ServerStatusComponent } from '../shared/server-status/server-status.component';

interface Screen {
  title: string;
  description: string;
  image: string;
  alt: string;
}

@Component({
  selector: 'app-info',
  standalone: true,
  imports: [CommonModule, ServerStatusComponent],
  templateUrl: './info.component.html',
  styleUrl: './info.component.css',
})
export default class InfoComponent {

  /**
   * Vía de contacto para coordinar una demostración en vivo. El código fuente
   * no se comparte, así que no se enlaza ningún repositorio.
   */
  readonly contactUrl =
    'https://www.linkedin.com/in/juan-jose-valbuena-camacho-848549278';

  readonly stack = [
    'Angular 17', 'TypeScript', 'Tailwind CSS',
    'Spring Boot 3.3', 'Java 17', 'Spring Security', 'JWT',
    'PostgreSQL', 'Docker',
  ];

  readonly screens: Screen[] = [
    {
      title: 'Inventario',
      description:
        'Los indicadores resumen el estado del negocio: productos registrados, valor total del ' +
        'inventario y alertas de reposición. La tabla filtra por nombre, categoría o proveedor, y ' +
        'el nivel de stock se comunica con color e ícono para interpretarlo sin leer la cifra.',
      image: 'assets/screens/inventory.png',
      alt: 'Panel de inventario con indicadores y tabla de productos',
    },
    {
      title: 'Punto de venta',
      description:
        'El flujo de venta completo en una pantalla: catálogo buscable, datos del cliente y carrito ' +
        'con el total siempre visible. Al agregar productos se valida el stock disponible ' +
        'considerando lo que ya está en el carrito.',
      image: 'assets/screens/invoices.png',
      alt: 'Pantalla de punto de venta con carrito de compra',
    },
    {
      title: 'Alertas de stock',
      description:
        'Reúne los productos por debajo del umbral, ordenados de más a menos crítico, y calcula ' +
        'cuántas unidades faltan en total para volver a un nivel saludable.',
      image: 'assets/screens/management.png',
      alt: 'Listado de productos que necesitan reposición',
    },
    {
      title: 'Alta de productos',
      description:
        'Incluye una calculadora de precio sugerido: a partir del costo por unidad y el margen de ' +
        'ganancia deseado, devuelve el precio de venta.',
      image: 'assets/screens/create-product.png',
      alt: 'Formulario de creación de producto',
    },
    {
      title: 'Usuarios y roles',
      description:
        'La gestión de cuentas está restringida al rol de administrador, con la validación aplicada ' +
        'en el servidor y no solo en la interfaz. No existe registro público: las cuentas las crea ' +
        'un administrador.',
      image: 'assets/screens/admin-control-users.png',
      alt: 'Panel de administración de usuarios',
    },
  ];

  constructor(private router: Router) {}

  goToLogin() {
    this.router.navigate(['/auth']);
  }
}
