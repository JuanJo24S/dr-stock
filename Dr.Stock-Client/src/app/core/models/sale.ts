export interface Customer {
  name: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
}

export interface SaleItem {
  /** `null` si el producto se eliminó después de la venta. */
  productId: number | null;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

/** Venta registrada. El servidor calcula precios y total: el cliente solo manda cantidades. */
export interface Sale {
  id: number;
  createdAt: string;
  seller: string;
  customer: Customer | null;
  items: SaleItem[];
  total: number;
}

export interface NewSaleRequest {
  customer: Partial<Customer> | null;
  items: { productId: number; quantity: number }[];
}
