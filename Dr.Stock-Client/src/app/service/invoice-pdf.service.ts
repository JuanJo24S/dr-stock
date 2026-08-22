import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Business } from '../model/business.interface';

export interface InvoiceLineItem {
  productName: string;
  price: number;
  cant: number;
  total: number;
}

export interface InvoiceClient {
  name: string;
  phone: number | null;
  email: string;
  city: string;
}

@Injectable({
  providedIn: 'root'
})
export class InvoicePdfService {

  generate(business: Business, client: InvoiceClient, lineItems: InvoiceLineItem[], total: number): void {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('Recibo de venta', 80, 10);

    doc.setFontSize(12);
    const startY = 30;
    const offset = 10;

    doc.text(`Empresa: ${business.businessName}`, 14, startY);
    doc.text(`Dirección: ${business.address}`, 14, startY + offset);
    doc.text(`Teléfono: ${business.phone}`, 14, startY + offset * 2);
    doc.text(`Ubicacion: ${business.city} - ${business.state} `, 14, startY + offset * 3);

    const clientStartY = startY + offset * 5;
    doc.text('Datos del Cliente:', 14, clientStartY);
    doc.text(`Nombre: ${client.name || 'N/A'}`, 14, clientStartY + offset);
    doc.text(`Teléfono: ${client.phone ? client.phone.toString() : 'N/A'}`, 140, clientStartY + offset);
    doc.text(`Email: ${client.email || 'N/A'}`, 14, clientStartY + offset * 2);
    doc.text(`Ciudad: ${client.city || 'N/A'}`, 140, clientStartY + offset * 2);

    (doc as any).autoTable({
      head: [['#', 'Producto', 'Precio Unitario', 'Cantidad', 'Subtotal']],
      body: lineItems.map((item, index) => [
        index + 1,
        item.productName,
        this.formatCurrency(item.price),
        item.cant,
        this.formatCurrency(item.total)
      ]),
      startY: clientStartY + offset * 3 + 10,
      theme: 'striped',
      headStyles: { fillColor: [60, 141, 188] },
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.text(`Total: ${this.formatCurrency(total)}`, 14, finalY);

    const pdfBlob = doc.output('blob');
    const pdfURL = URL.createObjectURL(pdfBlob);
    window.open(pdfURL);
  }

  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value).replace('€', '$');
  }
}
