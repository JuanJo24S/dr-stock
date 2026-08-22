export interface User {
  id?: number | null;
  userName?: string;
  role?: string;
  password: string;
  createdAt?: Date;
}

export interface LoginResponse {
  token: string;
  id: number;
  userName: string;
  role: string;
}
