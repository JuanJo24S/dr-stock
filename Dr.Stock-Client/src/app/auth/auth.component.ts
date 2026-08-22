import { Router } from '@angular/router';
import { User } from '../model/user.interface';
import { Component } from '@angular/core';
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
export default class AuthComponent {

  userName: string = '';
  password: string = '';

  showLoginError = false; // Error alert

  constructor(private authService: AuthService, private router: Router) {} // constructor

  // login method
  login() {
    const account: User = this.auth();
    this.authService.login(account).subscribe({
      next: (response) => {
        this.goToHomeInventory();
      },
      error: (error) => {
        console.error('Error en el login', error);
        this.showLoginError = true;
      },
    });
  }

  // Method to redirect to HomeInventoryComponent
  goToHomeInventory() {
    this.router.navigate(['/home-inventory']);
  }

  // interface for login
  private auth() {
    return { userName: this.userName, password: this.password };
  }

}
