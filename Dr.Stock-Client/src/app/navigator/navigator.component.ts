import { Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { User } from '../model/user.interface';
import { CommonModule } from '@angular/common';
import { SharedService } from '../service/shared.service';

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
  isAdmin: boolean = false;
  onAdminRoute: boolean = false;

  private showConfigForm: boolean = false;


  constructor(private router: Router, private authService: AuthService, private sharedService: SharedService) {}

  toggleFormUserControll(){
    this.sharedService.toggleBooleanValue(true);
  }

  toggleFormBusinessControll() {
    this.sharedService.toggleBooleanValue(false);
  }


  lastUrl(url: string) {
    if(typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('lastUrl', url);
    }
}


  checkAdminRoute() {
    this.onAdminRoute = this.router.url.includes('/admin-controll');
  }

  private checkIfAdmin() {
    this.isAdmin = this.role === 'Admin';
  }

  goToHomeComponent() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/home-inventory']).then(()=>{
      this.checkAdminRoute();
    });

  }

  goToInvoices() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/invoices']).then(()=>{
      this.checkAdminRoute();
    });

  }

  goToAdminControl() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/admin-controll']).then(() => {
        this.checkAdminRoute();
    });
  }

  goToManagement() {
    this.lastUrl(this.router.url);
    this.router.navigate(['/management']).then(() => {
      this.checkAdminRoute();
    });
  }


  goBack(){
    this.router.navigate([localStorage.getItem('lastUrl') || '']).then(() => {
      this.checkAdminRoute();
  });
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
        this.checkIfAdmin(); // Verifica si el usuario es admin
      },
      error: (error) => {
        console.error('Error fetching user data', error);
      }
    });
  }

  logOut() {
    this.authService.logOut();
    this.router.navigate(['/auth']);
  }

  ngOnInit(): void {
    this.checkAdminRoute(); // Verifica si estás en la ruta de admin

    // Verifica si estás en un entorno de navegador
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      // Accede a localStorage solo si está disponible
      this.id = parseInt(localStorage.getItem('userId') || '0', 10);
      this.userName = localStorage.getItem('userName') || '';
      this.role = localStorage.getItem('userRole') || '';

      // Si no hay ID, llama a getUserData
      if (!this.id) {
        this.getUserData();
      } else {
        this.checkIfAdmin(); // Verifica si el usuario es admin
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
