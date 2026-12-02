import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BusinessApi } from '../../core/api/business.api';
import { formatDateTime } from '../../core/format/date';
import { formatInteger, formatMoney } from '../../core/format/money';
import { Business } from '../../core/models/business';
import { Sale } from '../../core/models/sale';
import { customerDetails, customerName, receiptFileName, receiptNumber } from './receipt';

/** brand-700 y neutros de la interfaz, en RGB para jsPDF. */
const BRAND: [number, number, number] = [24, 111, 108];
const TEXT: [number, number, number] = [23, 28, 28];
const MUTED: [number, number, number] = [92, 112, 111];
const MARGIN = 16;

/** Lo que jspdf-autotable deja en el documento tras dibujar la tabla. */
interface WithAutoTable {
  lastAutoTable?: { finalY: number };
}

/**
 * Recibo en PDF, armado siempre con la venta que devolvió el servidor (no con
 * el carrito): así el papel dice exactamente lo que quedó registrado.
 * jsPDF pesa cerca de 400 KB, así que se carga solo al descargar.
 */
@Injectable({ providedIn: 'root' })
export class ReceiptPdfService {
  private readonly businessApi = inject(BusinessApi);

  async download(sale: Sale): Promise<void> {
    const [{ jsPDF }, { autoTable }, business] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
      this.loadBusiness(),
    ]);

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const width = doc.internal.pageSize.getWidth();

    // Encabezado de marca
    doc.setFillColor(...BRAND);
    doc.rect(0, 0, width, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(business?.name || 'Dr.Stock', MARGIN, 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    businessLines(business).forEach((line, index) => doc.text(line, MARGIN, 20 + index * 4.5));

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('RECIBO DE VENTA', width - MARGIN, 14, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`N.º ${receiptNumber(sale.id)}`, width - MARGIN, 20, { align: 'right' });

    // Datos de la venta
    let y = 44;
    doc.setTextColor(...TEXT);
    doc.setFontSize(10);
    const rows: [string, string][] = [
      ['Fecha', formatDateTime(sale.createdAt)],
      ['Atendió', sale.seller],
      ['Cliente', customerName(sale.customer)],
    ];
    for (const [label, value] of rows) {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, MARGIN, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value, MARGIN + 22, y);
      y += 5.5;
    }
    doc.setTextColor(...MUTED);
    for (const line of customerDetails(sale.customer)) {
      doc.text(line, MARGIN + 22, y);
      y += 5;
    }

    // Productos
    autoTable(doc, {
      startY: y + 4,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Producto', 'Cant.', 'Precio unitario', 'Subtotal']],
      body: sale.items.map((item) => [
        item.productName,
        formatInteger(item.quantity),
        formatMoney(item.unitPrice),
        formatMoney(item.subtotal),
      ]),
      styles: { font: 'helvetica', fontSize: 10, textColor: TEXT, cellPadding: 2.5 },
      headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [244, 246, 246] },
      columnStyles: {
        1: { halign: 'right', cellWidth: 18 },
        2: { halign: 'right', cellWidth: 36 },
        3: { halign: 'right', cellWidth: 36 },
      },
    });

    const tableEnd = (doc as unknown as WithAutoTable).lastAutoTable?.finalY ?? y + 20;

    // Total
    doc.setDrawColor(...BRAND);
    doc.setLineWidth(0.4);
    doc.line(width - MARGIN - 72, tableEnd + 4, width - MARGIN, tableEnd + 4);
    doc.setTextColor(...TEXT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Total', width - MARGIN - 72, tableEnd + 11);
    doc.text(formatMoney(sale.total), width - MARGIN, tableEnd + 11, { align: 'right' });

    // Pie
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('Gracias por su compra.', width / 2, tableEnd + 26, { align: 'center' });

    doc.save(receiptFileName(sale.id));
  }

  /** Sin datos del negocio (o si fallan) el recibo sale igual, con la marca Dr.Stock. */
  private async loadBusiness(): Promise<Business | null> {
    try {
      return await firstValueFrom(this.businessApi.get());
    } catch {
      return null;
    }
  }
}

function businessLines(business: Business | null): string[] {
  if (!business) { return []; }
  const place = [business.city, business.state].filter(Boolean).join(', ');
  return [
    [business.address, place].filter(Boolean).join(' · '),
    business.phone ? `Tel. ${business.phone}` : '',
  ].filter(Boolean);
}
