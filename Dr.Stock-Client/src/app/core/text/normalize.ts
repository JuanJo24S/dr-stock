/** Minúsculas y sin tildes, para que "cámara" encuentre "camara" y al revés. */
export function normalizeText(value: string | number | null | undefined): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** ¿Alguno de los campos contiene la búsqueda? Una búsqueda vacía coincide con todo. */
export function matchesQuery(query: string, fields: (string | number | null | undefined)[]): boolean {
  const needle = normalizeText(query);
  return !needle || fields.some((field) => normalizeText(field).includes(needle));
}
