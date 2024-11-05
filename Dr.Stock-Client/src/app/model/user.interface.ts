export interface User {
  id?: number | null;
  userName?: string;
  role?: string;
  password: string;
  createdAt?: Date;
}
