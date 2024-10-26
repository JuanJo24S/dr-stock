export interface Invoice{
  id?: number | null;
  productName: string;
  cant: number;
  price: number;
  totalPriceUnity: number;
  total: number;
  invoiceDate: Date;
}
