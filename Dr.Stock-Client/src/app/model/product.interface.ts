export interface Product{
  id?: number | null;
  name: string;
  description?: string;
  price: number;
  stockAmount?: number | null;
  category?: string;
  provider?: string;
}
