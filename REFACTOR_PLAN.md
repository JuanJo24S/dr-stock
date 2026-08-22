# Plan de Refactor — Dr.Stock

Roadmap de trabajo paso a paso. Cada ítem se marca `[x]` cuando esté hecho. No saltar de fase sin cerrar la anterior salvo acuerdo explícito.

---

## Fase 0 — Infraestructura local (hecho)

- [x] `docker-compose.yml` con PostgreSQL 16 (healthcheck, volumen persistente, init automático desde `init_db.sql`).
- [x] Backend migrado de MariaDB a PostgreSQL (`pom.xml` + `application.properties`, credenciales ahora vía variables de entorno).
- [x] `init_db.sql` adaptado a sintaxis Postgres.
- [x] `.env` / `.env.example` + `.gitignore` para no volver a commitear credenciales.
- [x] Fix de bug preexistente: `jspdf@2.5.2` no trae sus `.d.ts` publicados → se agregó `Dr.Stock-Client/src/jspdf.d.ts`.
- [x] `Dockerfile` para `dr.StockApi` (multi-stage Maven → JRE) y `Dr.Stock-Client` (Node, `ng serve` con hot-reload vía volumen montado).
- [x] `docker-compose.yml` orquesta los 3 servicios (`db`, `backend`, `frontend`) con dependencias y healthcheck.

### Cómo levantar todo

```
docker compose up -d --build
```

Esto levanta Postgres, compila y arranca el backend (`localhost:8080`) y arranca el frontend con hot-reload (`localhost:4200`). La primera vez tarda varios minutos (descarga de imágenes + dependencias Maven/npm); las siguientes veces es mucho más rápido gracias al cache de capas de Docker.

- Ver logs en vivo: `docker compose logs -f backend` / `frontend` / `db`
- Apagar todo: `docker compose down` (agregar `-v` para borrar también los datos de Postgres)
- Reconstruir solo un servicio tras cambiar dependencias: `docker compose up -d --build backend` (o `frontend`)
- El frontend corre con `ng serve --host 0.0.0.0 --poll 2000` dentro del contenedor: no puede abrir el navegador automáticamente (no hay entorno gráfico dentro del contenedor), así que hay que abrir `http://localhost:4200` a mano.

## Fase 1 — Seguridad crítica

- [ ] Sacar `application.properties` del repo (dejar de trackearlo en git) y mover credenciales a variables de entorno / `application-local.properties` ignorado.
- [ ] Rotar la contraseña de MariaDB que quedó expuesta en el historial de git.
- [ ] Implementar autenticación real (JWT o sesión) en `AccountAuthController` / `SecurityConfig` — el login actual no emite token.
- [ ] Restringir `SecurityConfig` para que los endpoints de escritura/borrado requieran autenticación (hoy `/api/**` es `permitAll()`).
- [ ] Unificar configuración de CORS (`SecurityConfig` vs `WebConfig` están duplicadas y no conectadas entre sí).
- [ ] Agregar `AuthGuard` en Angular para proteger rutas (`home-inventory`, `management`, `admin-controll`) contra acceso directo sin login.
- [ ] Cambiar login de "por ID numérico" a "por username" (ya existe `findByUserName` sin usar).
- [ ] Dejar de exponer el hash de password en las respuestas JSON de `Account` (login, list de usuarios, etc.).

## Fase 2 — Bugs funcionales

- [ ] `InvoiceService`: agregar `@AllArgsConstructor`/inyección del repositorio (hoy es `null`, rompe crear/buscar facturas).
- [ ] `invoice.service.ts`: corregir typo `htttp://` → `http://`.
- [ ] `InvoiceController.create`: cambiar `@GetMapping` con `@RequestBody` por `@PostMapping`.
- [ ] `ProductController` / `ProductPriceControler`: corregir `@GetMapping({"id"})` → `@GetMapping("/{id}")`.
- [ ] `ProductPriceControler`: decidir si se implementa lógica real de "precio sugerido" o se elimina el endpoint (hoy reutiliza `updateProduct` y modifica datos en un GET).

## Fase 3 — Configuración por entorno

- [ ] Crear `environment.ts` / `environment.prod.ts` en Angular con la base URL de la API.
- [ ] Reemplazar las URLs hardcodeadas (`http://localhost:8080/...`) en los 6 servicios (`auth`, `products`, `invoice`, `business`, `user`, y el que falte) por el environment.

## Fase 4 — DTOs y manejo de errores

- [ ] Introducir DTOs de request/response en los controllers en vez de exponer entidades JPA directamente.
- [ ] Unificar el manejo de errores (hoy mezcla `body(null)` + status, y `catch (Exception e)` genérico que oculta la causa real, ej. en `AccountAuthController.signUp`).

## Fase 5 — Limpieza y mantenibilidad

- [ ] Separar lógica de `invoices.component.ts` (341 líneas) y `admin-controll.component.ts` (338 líneas) en servicios/subcomponentes más chicos.
- [ ] Agregar tests mínimos (backend: servicios críticos; frontend: componentes/servicios clave).

---

## Notas de contexto (de la auditoría inicial)

- Stack: Spring Boot 3.3.2 + Hibernate/JPA + MariaDB (backend), Angular 17 standalone + SSR (frontend).
- `ddl-auto=update`: Hibernate genera/actualiza el esquema en runtime a partir de las entidades.
- `Business` usa patrón singleton-row (`id = 1` hardcodeado) — funciona pero es frágil.
