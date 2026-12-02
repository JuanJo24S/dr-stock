# Dr.Stock — frontend

Aplicación Angular 17 (componentes standalone y signals, Tailwind). La documentación general del
proyecto está en el [README de la raíz](../README.md).

## Desarrollo

Necesita la API corriendo en `http://localhost:8080` (por ejemplo con `docker compose up -d db backend`
desde la raíz).

```bash
npm install
npx ng serve            # http://localhost:4200
```

## Pruebas y compilación

```bash
npx ng test --watch=false --browsers=ChromeHeadless
npx ng build                            # producción (API en Render, environment.prod.ts)
npx ng build --configuration docker     # imagen de Docker (API en /api, detrás de nginx)
```

## Estructura

```
src/app/
├── core/        clientes de la API, sesión y guardas, formato es-CO/COP, reglas de stock
├── features/    una carpeta por pantalla: auth, account, inventory, sales, restock, admin, info
├── layout/      barra superior, menú de cuenta, barra inferior en el celular
└── shared/ui/   diálogo, avisos, estados de carga/vacío/error, buscador, paginador
nginx/           configuración del contenedor: proxy de /api y /ws, cabeceras de seguridad
```
