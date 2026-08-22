import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { User } from '../model/user.interface';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
})
export default class AuthComponent implements OnInit {

  userName: string = '';
  password: string = '';

  isLoading = false;

  /** Credenciales rechazadas por el servidor. */
  showLoginError = false;

  /**
   * El servidor no respondió. Suele ser el plan gratuito despertando, así que
   * se distingue del error de credenciales para no culpar al usuario.
   */
  serverUnreachable = false;

  /** Se activa cuando el interceptor cerró la sesión por token vencido. */
  sessionExpired = false;

  /** Alterna la visibilidad del campo de contraseña. */
  showPassword = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.sessionExpired = this.route.snapshot.queryParamMap.get('expired') === 'true';
  }

  login() {
    if (!this.userName || !this.password) { return; }

    this.isLoading = true;
    this.showLoginError = false;
    this.serverUnreachable = false;
    this.sessionExpired = false;

    const account: User = this.auth();
    this.authService.login(account).subscribe({
      next: () => {
        this.isLoading = false;
        this.goToHomeInventory();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error en el login', error);
        this.isLoading = false;

        // `status 0` significa que la petición no llegó a destino: servidor
        // apagado, dormido o sin red. Mostrarlo como "contraseña incorrecta"
        // haría creer al usuario que se equivocó.
        if (error.status === 0 || error.status >= 500) {
          this.serverUnreachable = true;
        } else {
          this.showLoginError = true;
        }
      },
    });
  }

  goToInfo() {
    this.router.navigate(['/info']);
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  goToHomeInventory() {
    this.router.navigate(['/home-inventory']);
  }

  private auth() {
    return { userName: this.userName, password: this.password };
  }
}
