import { NavigationEnd, Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { filter } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { CommonModule } from '@angular/common';
import { SharedService } from '../service/shared.service';
import { ServerStatusComponent } from '../shared/server-status/server-status.component';
import { ChangePasswordComponent } from '../shared/change-password/change-password.component';

@Component({
  selector: 'app-navigator',
  standalone: true,
  imports: [CommonModule, ServerStatusComponent, ChangePasswordComponent],
  templateUrl: './navigator.component.html',
  styleUrls: ['./navigator.component.css']
})
export default class NavigatorComponent implements OnInit {

  id: number | null = null;
  userName: string = '';
  role: string = '';
  isAdmin: boolean = false;
  onAdminRoute: boolean = false;

  // Ruta activa, para resaltar el enlace correspondiente en la barra.
  currentUrl: string = '';

  // Sección activa dentro del panel de administración.
  adminSection: 'users' | 'business' = 'users';

  /** Cambio de la propia contraseña. Disponible para cualquier rol. */
  showChangePassword = false;

  constructor(private router: Router, private authService: AuthService, private sharedService: SharedService) {}

  isActive(path: string): boolean {
    return this.currentUrl.includes(path);
  }

  toggleFormUserControll() {
    this.adminSection = 'users';
    this.sharedService.toggleBooleanValue(true);
  }

  toggleFormBusinessControll() {
    this.adminSection = 'business';
    this.sharedService.toggleBooleanValue(false);
  }

  /** Guarda la ruta previa para que "Regresar" del panel admin vuelva a ella. */
  lastUrl(url: string) {
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('lastUrl', url);
    }
  }

  checkAdminRoute() {
    this.onAdminRoute = this.router.url.includes('/admin-controll');
  }

  goToHomeComponent() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/home-inventory']);
  }

  goToInvoices() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/invoices']);
  }

  goToAdminControl() {
    this.lastUrl(this.router.url);
    this.adminSection = 'users';
    this.router.navigate(['/admin-controll']);
  }

  goToManagement() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/management']);
  }

  goBack() {
    const previous = typeof window !== 'undefined' && localStorage
      ? localStorage.getItem('lastUrl')
      : null;

    this.router.navigate([previous || '/home-inventory']);
  }

  openChangePassword() {
    this.showChangePassword = true;
  }

  closeChangePassword() {
    this.showChangePassword = false;
  }

  logOut() {
    this.authService.logOut();
    this.router.navigate(['/auth']);
  }

  ngOnInit(): void {
    this.currentUrl = this.router.url;
    this.checkAdminRoute();

    // Mantiene sincronizados el enlace activo y el modo administración.
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl = event.urlAfterRedirects;
        this.checkAdminRoute();
      });

    // Los datos de sesión los expone AuthService, que es quien los guardó
    // al iniciar sesión.
    this.id = this.authService.getId();
    this.userName = this.authService.getUserName();
    this.role = this.authService.getRole();
    this.isAdmin = this.authService.isAdmin();
  }
}
