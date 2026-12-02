// Imagen de Docker: nginx sirve la aplicación y reenvía /api y /ws al backend,
// así que la API vive en el mismo origen y basta una ruta relativa.
export const environment = {
  production: true,
  apiUrl: '/api',
};
