export interface Invoice{
  id?: number | null;
  productName: string;
  cant: number | null;
  price: number | null;
  total: number;
  invoiceDate: Date;
}
