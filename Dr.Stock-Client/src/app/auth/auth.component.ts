import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { User } from '../model/user.interface';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { DatabaseStatus, ServerStatus, ServerStatusService } from '../service/server-status.service';
import { ServerStatusComponent } from '../shared/server-status/server-status.component';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, CommonModule, ServerStatusComponent],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
})
export default class AuthComponent implements OnInit, OnDestroy {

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

  /** Estado del backend, publicado por el WebSocket de salud. */
  serverStatus: ServerStatus = 'checking';

  /** Estado de la base. Sin ella no se puede autenticar a nadie. */
  databaseStatus: DatabaseStatus = 'checking';

  private statusSubscription?: Subscription;
  private databaseSubscription?: Subscription;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private serverStatusService: ServerStatusService
  ) {}

  ngOnInit(): void {
    this.sessionExpired = this.route.snapshot.queryParamMap.get('expired') === 'true';

    this.statusSubscription = this.serverStatusService.status$.subscribe((status) => {
      this.serverStatus = status;

      // Si el servidor volvió, el aviso de "no responde" ya no aplica.
      if (status === 'online') { this.serverUnreachable = false; }
    });

    this.databaseSubscription = this.serverStatusService.database$.subscribe((database) => {
      this.databaseStatus = database;
    });
  }

  ngOnDestroy(): void {
    this.statusSubscription?.unsubscribe();
    this.databaseSubscription?.unsubscribe();
  }

  /** El aviso se muestra tanto si falló el login como si el monitor lo detectó antes. */
  get showServerNotice(): boolean {
    return this.serverUnreachable
      || this.databaseUnavailable
      || this.serverStatus === 'waking'
      || this.serverStatus === 'offline';
  }

  /**
   * El servidor atiende pero la base no responde. Es distinto de un servidor
   * dormido: esperar no lo resuelve, y decir "se está iniciando" haría que el
   * usuario reintentara en vano.
   */
  get databaseUnavailable(): boolean {
    return this.serverStatus === 'online' && this.databaseStatus === 'unavailable';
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
