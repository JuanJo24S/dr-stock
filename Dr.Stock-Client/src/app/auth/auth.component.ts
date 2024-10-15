import { Router } from '@angular/router';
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
  host: {
    ngSkipHydration: '',
  },
})
export default class AuthComponent implements OnInit {

  // Variables for auth
  id: number | null = null;
  userName: string = '';
  role: string = '';
  password: string = '';
  confirmPassword: string = '';

  users: any[] = []; // Array for list of users

  isLoginForm = true; // Controll form to show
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

  // singUp method
  signUp() {
    if (
      !this.userName ||
      !this.role ||
      !this.password ||
      !this.confirmPassword
    ) {
      alert('All fields are required');
      return;
    }

    if (this.password !== this.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    const account: User = this.createAccount();
    console.log('Datos enviados para registro:', account); // Sent data log
    this.authService.createAccount(account).subscribe({
      next: (response) => {
        this.loadUsers();
        this.goToHomeInventory(); // Redirigir a home-inventory
        this.clearFields(); // Limpia los campos después del registro
      },
      error: (error) => {
        console.error('Error en el registro', error);
        alert('Error en el registro: ' + error.message); // Mostrar mensaje de error
      },
    });
  }

  // Método para limpiar campos
  clearFields() {
    this.id = null;
    this.userName = '';
    this.role = '';
    this.password = '';
    this.confirmPassword = '';
  }


  // load users method
  loadUsers() {
    this.authService.list().subscribe({
      next: (users: any[]) => {
        this.users = users;
        console.log('Usuarios obtenidos:', this.users); // Print users in console
      },
      error: (error) => {
        console.error('Error al obtener usuarios:', error); // Error handling
      },
    });
  }

  // Method to redirect to HomeInventoryComponent
  goToHomeInventory() {
    this.router.navigate(['/home-inventory']);
  }

  // Method to toggle between login and signup form
  toggleForm() {
    this.isLoginForm = !this.isLoginForm;
    this.showLoginError = false; // Reset error message in login-form
  }

  // Method to check if login form is valid
  isSignUpValid(): boolean {
    return (
      this.password === this.confirmPassword &&
      !!this.userName &&
      !!this.role &&
      !!this.password &&
      !!this.confirmPassword
    );
  }

  // Initializer
  ngOnInit(): void {
    this.loadUsers();
  }

  // interface for login
  private auth() {
    return { id: this.id, password: this.password };
  }

  // interface for sing up
  private createAccount(): any {
    return {
      id: this.id,
      userName: this.userName,
      role: this.role,
      password: this.password,
    };
  }
}
