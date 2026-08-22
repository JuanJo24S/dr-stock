import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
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

  /**
   * Arranca oculta y se resuelve con la ruta real antes del primer render.
   * Si arrancara en `true`, la barra parpadearía sobre la pantalla de login.
   */
  isNavVisible = false;

  constructor(private router: Router) {}

  ngOnInit(): void {
    // Estado inicial según la URL con la que se cargó la aplicación.
    this.updateNavVisibility(this.router.url);

    // Solo NavigationEnd: los eventos intermedios todavía exponen la URL
    // anterior, lo que hacía calcular la visibilidad con el valor equivocado.
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.updateNavVisibility(event.urlAfterRedirects));
  }

  private updateNavVisibility(url: string): void {
    // Las rutas públicas traen su propia cabecera y no requieren sesión, así
    // que la barra de navegación (que muestra datos del usuario) no aplica.
    this.isNavVisible = !url.startsWith('/auth') && !url.startsWith('/info');
  }
}
