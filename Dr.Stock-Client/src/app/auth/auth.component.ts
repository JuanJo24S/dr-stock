import { ActivatedRoute, Router } from '@angular/router';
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

  showLoginError = false;
  isLoading = false;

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
    this.sessionExpired = false;

    const account: User = this.auth();
    this.authService.login(account).subscribe({
      next: () => {
        this.isLoading = false;
        this.goToHomeInventory();
      },
      error: (error) => {
        console.error('Error en el login', error);
        this.isLoading = false;
        this.showLoginError = true;
      },
    });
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
