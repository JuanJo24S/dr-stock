  import { Component, Input, OnInit } from '@angular/core';
  import { Router, RouterOutlet } from '@angular/router';
  import NavigatorComponent from './navigator/navigator.component';
  import { CommonModule } from '@angular/common';

  @Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet, NavigatorComponent, CommonModule],
    templateUrl: './app.component.html',
    styleUrl: './app.component.css'
  })
  export class AppComponent implements OnInit {
    title = 'Dr.Stock';


    isNavVisible = true; // Por defecto visible


    constructor(private router: Router) {}


    ngOnInit(): void {
      this.router.events.subscribe(() => {
        this.checkRoute();
      });
    }

    checkRoute() {
      const currentRoute = this.router.url; // Obtiene la ruta actual

      // Comprueba si la ruta es de autenticación (ajusta según tu configuración de rutas)
      if (currentRoute.includes('auth')) {
        this.isNavVisible = false; // Oculta el navegador en la ruta de login
      } else {
        this.isNavVisible = true; // Muestra el navegador en otras rutas
      }
    }
  }
