export interface Product{
  id?: number | null;
  name?: string;
  description?: string;
  price?: number | null;
  stockAmount?: number | null;
  category?: string;
  provider?: string;
}
