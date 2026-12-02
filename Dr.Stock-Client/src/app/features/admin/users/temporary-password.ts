/** Sin caracteres que se confunden al dictarlos o copiarlos a mano (0/O, 1/l/I). */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/**
 * Contraseña temporal aleatoria para entregar a una persona. Usa
 * `crypto.getRandomValues`, no `Math.random`. Debe cambiarse al primer ingreso.
 */
export function temporaryPassword(length = 12): string {
  const limit = 256 - (256 % ALPHABET.length);
  let password = '';

  while (password.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      // Descarta los valores que romperían la uniformidad del módulo.
      if (byte < limit && password.length < length) { password += ALPHABET[byte % ALPHABET.length]; }
    }
  }
  return password;
}
