import { Customer } from '../../core/models/sale';

/** Número visible de la venta: el id con ceros a la izquierda (000042). */
export function receiptNumber(saleId: number): string {
  return String(saleId).padStart(6, '0');
}

export function receiptFileName(saleId: number): string {
  return `recibo-${receiptNumber(saleId)}.pdf`;
}

/** Nombre del cliente para mostrar; sin datos es una venta a consumidor final. */
export function customerName(customer: Customer | null | undefined): string {
  return customer?.name?.trim() || 'Consumidor final';
}

/** Líneas de contacto del cliente que sí tienen dato (las vacías no se imprimen). */
export function customerDetails(customer: Customer | null | undefined): string[] {
  if (!customer) { return []; }
  return [
    customer.phone ? `Teléfono: ${customer.phone}` : null,
    customer.email ? `Correo: ${customer.email}` : null,
    customer.city ? `Ciudad: ${customer.city}` : null,
  ].filter((line): line is string => line !== null);
}
