import { Router }  from '@angular/router';
import { Auth } from '../model/auth.interface';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [ FormsModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css'
})
export default class AuthComponent implements OnInit{

  // Variables for auth
  id: number | null = null;
  userName: string = "";
  role: string = "";
  password : string = "";

  users: any[] = []; // Array for list of users



  constructor(private authService: AuthService, private router : Router) { } // constructor

  // login method
  login() {
    const account: Auth = this.auth();
    this.authService.login(account).subscribe({
      next: response => {
        // Manejo exitoso, redirigir o mostrar un mensaje
      },
      error: error => {
        // Manejo del error, mostrar un mensaje al usuario
      }
    });
  }

  // singup method
  singUp(){
    const account : Auth = this.createAccount();
    this.authService.createAccount(account).subscribe({
      next: response => {
        console.log("Cuenta creada exitosamente", response);
        console.log("rol seleccinado", this.role, response);
        this.loadUsers();
        // Manejo exitoso, redirigir o mostrar un mensaje
      },
      error: error => {
        // Manejo del error, mostrar un mensaje al usuario
      }
    });

  }

  // load users method
  loadUsers(){
    this.authService.list().subscribe({
      next: (users: any[]) => {
        this.users = users;
        console.log('Usuarios obtenidos:', this.users); // Imprimir los usuarios en la consola
      },
      error: (error) => {
        console.error('Error al obtener usuarios:', error); // Manejo de errores
      }
    });
  }

  // Método para redirigir a HomeInventoryComponent
  goToHomeInventory() {
    this.router.navigate(['/home-inventory']);
  }


  // Initializer
  ngOnInit(): void {
    this.loadUsers();
  }

  // interface for login
  private auth(){
    return { id: this.id, password: this.password}
  }


  // interface for sing up
  private createAccount(): Auth{
    return { id: this.id, userName: this.userName, role: this.role, password: this.password}
  }

}
