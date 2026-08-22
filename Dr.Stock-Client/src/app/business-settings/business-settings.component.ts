import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Business } from '../model/business.interface';
import { BusinessService } from '../service/business.service';

@Component({
  selector: 'app-business-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './business-settings.component.html',
  styleUrl: './business-settings.component.css',
})
export default class BusinessSettingsComponent implements OnInit {

  businessName: string = '';
  address: string = '';
  phone: string = '';
  city: string = '';
  state: string = '';

  businessAlreadyCreated: boolean = false;

  constructor(private businessService: BusinessService) {}

  ngOnInit(): void {
    this.businesCheckCreated();
  }

  businesCheckCreated() {
    this.businessService.getBusiness().subscribe({
      next: (business: Business) => {
        if (business) {
          this.businessAlreadyCreated = true;
          this.businessName = business.businessName;
          this.address = business.address;
          this.phone = business.phone;
          this.city = business.city;
          this.state = business.state;
        } else {
          this.businessAlreadyCreated = false;
        }
      },
      error: (error) => {
        console.error('Error al obtener la información del negocio:', error);
        this.businessAlreadyCreated = false;
      },
    });
  }

  createBusiness() {
    const business: Business = this.buildBusiness();

    this.businessService.createBusiness(business).subscribe({
      next: () => {
        this.businessAlreadyCreated = true;
        this.businesCheckCreated();
        alert('Negocio creado exitosamente');
      }
    });
  }

  updateBusinessData() {
    const business: Business = this.buildBusiness();

    this.businessService.updateBusiness(business).subscribe({
      next: () => {
        alert('Negocio actualizado');
        this.businesCheckCreated();
      }
    });
  }

  conditionalBusiness() {
    (!this.businessAlreadyCreated) ? this.createBusiness() : this.updateBusinessData();
  }

  private buildBusiness(): Business {
    return {
      businessName: this.businessName,
      address: this.address,
      phone: this.phone,
      city: this.city,
      state: this.state,
    };
  }
}
