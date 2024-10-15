import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-navigator',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navigator.component.html',
  styleUrl: './navigator.component.css'
})
export default class NavigatorComponent {

  constructor(private router: Router){ }

  goToHomeComponent() {
    this.router.navigate(['/home-inventory']);
  }

  goToInvoices() {
    this.router.navigate(['/invoices']);
  }

}
