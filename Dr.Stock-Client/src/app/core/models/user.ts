/** Roles que entiende el servidor. La etiqueta visible sale de `ROLE_LABELS`. */
export type Role = 'ADMIN' | 'USER';

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  USER: 'Usuario',
};

/** Cuenta en sesión, tal como la devuelve `/auth/login` y `/auth/me`. */
export interface SessionUser {
  id: number;
  username: string;
  role: Role;
  mustChangePassword: boolean;
}

/** Respuesta de login y de cambio de contraseña: el token nuevo y su dueño. */
export interface AuthResponse {
  token: string;
  /** Instante ISO-8601 en que vence el token. */
  expiresAt: string;
  user: SessionUser;
}

export interface Credentials {
  username: string;
  password: string;
}

/** Cuenta en el listado de administración. */
export interface UserAccount {
  id: number;
  username: string;
  role: Role;
  createdAt: string;
  /** Tiene una contraseña temporal pendiente de cambiar. */
  mustChangePassword: boolean;
}

export interface UserInput {
  username: string;
  role: Role;
}

export interface NewUserInput extends UserInput {
  password: string;
}

/** Largo permitido de contraseña: el mismo que exige el servidor (bcrypt usa hasta 72 bytes). */
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;
