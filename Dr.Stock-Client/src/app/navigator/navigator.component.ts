import { Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service'; // Asegúrate de importar AuthService
import { User } from '../model/user.interface';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-navigator',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navigator.component.html',
  styleUrls: ['./navigator.component.css']
})
export default class NavigatorComponent implements OnInit {

  id: number | null = null;
  userName: string = '';
  role: string = '';
  password: string = '';

  constructor(private router: Router, private authService: AuthService) {}

  goToHomeComponent() {
    this.router.navigate(['/home-inventory']);
  }

  goToInvoices() {
    this.router.navigate(['/invoices']);
  }

  getUserData() {
    const userId = this.authService.getId();
    if (userId === null) {
      console.warn('No user ID found');
      return;
    }

    this.authService.getUserById(userId).subscribe({
      next: (userData: User) => {
        this.userBuilder(userData);
      },
      error: (error) => {
        console.error('Error fetching user data', error);
      }
    });
  }

  logOut() {
    localStorage.clear();
    this.router.navigate(['/auth']);
  }

  ngOnInit(): void {
    // Verifica si estás en un entorno de navegador
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      // Accede a localStorage solo si está disponible
      this.id = parseInt(localStorage.getItem('userId') || '0', 10);
      this.userName = localStorage.getItem('userName') || '';
      this.role = localStorage.getItem('userRole') || '';

      // Si no hay ID, llama a getUserData
      if (!this.id) {
        this.getUserData();
      }
    }
  }


  private userBuilder(user: User): void {
    this.id = user.id ?? null;
    this.userName = user.userName ?? '-';
    this.role = user.role ?? '-';

    // Guardar en localStorage
    localStorage.setItem('userId', this.id?.toString() || '');
    localStorage.setItem('userName', this.userName);
    localStorage.setItem('userRole', this.role);
  }
}
