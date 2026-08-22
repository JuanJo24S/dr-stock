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
  isSaving = false;

  /** Mensaje de resultado mostrado bajo el formulario. */
  feedback: { type: 'success' | 'error'; text: string } | null = null;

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
    this.isSaving = true;

    this.businessService.createBusiness(business).subscribe({
      next: () => {
        this.businessAlreadyCreated = true;
        this.isSaving = false;
        this.showFeedback('success', 'Negocio creado correctamente');
        this.businesCheckCreated();
      },
      error: (error) => {
        console.error('Error al crear el negocio:', error);
        this.isSaving = false;
        this.showFeedback('error', 'No se pudo crear el negocio');
      },
    });
  }

  updateBusinessData() {
    const business: Business = this.buildBusiness();
    this.isSaving = true;

    this.businessService.updateBusiness(business).subscribe({
      next: () => {
        this.isSaving = false;
        this.showFeedback('success', 'Cambios guardados correctamente');
        this.businesCheckCreated();
      },
      error: (error) => {
        console.error('Error al actualizar el negocio:', error);
        this.isSaving = false;
        this.showFeedback('error', 'No se pudieron guardar los cambios');
      },
    });
  }

  conditionalBusiness() {
    (!this.businessAlreadyCreated) ? this.createBusiness() : this.updateBusinessData();
  }

  private showFeedback(type: 'success' | 'error', text: string) {
    this.feedback = { type, text };
    setTimeout(() => (this.feedback = null), 4000);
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
