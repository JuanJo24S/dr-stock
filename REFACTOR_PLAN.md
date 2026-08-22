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

- [x] Implementar autenticación real (JWT) en `AccountAuthController` / `SecurityConfig` — login emite un token firmado (HS512, `JwtService`), validado en cada request por `JwtAuthenticationFilter`.
- [x] Restringir `SecurityConfig`: solo `/api/auth/logIn` y `/api/auth/create` son públicos; todo lo demás requiere `Authorization: Bearer <token>` (sesión stateless, sin cookies).
- [x] Unificar configuración de CORS: se eliminó el `addCorsMappings` duplicado de `WebConfig`; ahora `SecurityConfig` usa el único bean `CorsConfigurationSource`.
- [x] Agregar `authGuard` (funcional, `CanActivateFn`) en Angular protegiendo `home-inventory`, `invoices`, `admin-controll` y `management`.
- [x] Agregar `authInterceptor` en Angular que adjunta el `Authorization: Bearer <token>` a cada request HTTP saliente.
- [x] Cambiar login de "por ID numérico" a "por username" (`AccountAuthController.login` ahora usa `accountService.findByUser`; formulario de Angular actualizado).
- [x] Dejar de exponer el hash de password: nuevo `AccountResponse` DTO (sin `password`) usado en `GET /api/account`, `GET /api/account/getUser/{id}` y `PUT /api/account/update/{id}`.
- [x] Eliminar el autoregistro público: se quitó el formulario de registro y el botón toggle de `auth.component` (solo queda login). `POST /api/auth/create` ahora requiere `Authorization: Bearer <token>` de una cuenta con rol Admin (`hasRole("ADMIN")` en `SecurityConfig`) — verificado con curl: sin token → 403, admin → 201, usuario normal → 403.
- [x] Cuenta admin "quemada" para el primer acceso: `userName: admin` / `password: admin123` (seed en `init_db.sql`, hash bcrypt generado con el propio `PasswordEncoder` de la app). El panel `admin-controll` (ya existente) es ahora el único lugar desde donde se crean cuentas nuevas, con el rol que corresponda.
- [x] Solo Admin puede editar/eliminar cuentas y cambiar passwords: en `SecurityConfig` se restringieron por método+ruta `PUT /api/auth/changePassword/**`, `PUT /api/account/update/**` y `DELETE /api/account/delete/**` a `hasRole("ADMIN")`. Verificado con curl: usuario normal → 403 en los tres; admin → 200/200/204. Ya no hay IDOR posible vía estos endpoints (un usuario común no puede tocar ninguna cuenta, ni siquiera la propia, por API — la gestión de cuentas es 100% responsabilidad del admin, tal como se pidió).
- [ ] Sacar `application.properties` del repo por completo (hoy sigue trackeado, pero ya sin secretos reales — usa `${DB_PASSWORD:dr_stock}` con default no sensible). Pendiente si se quiere ir más allá.
- [ ] Rotar la contraseña real de MariaDB que quedó expuesta en el historial de git (ya no se usa en la app, pero si esa contraseña se reutiliza en otro lado, rotarla ahí — esto es una acción fuera del código).

**Cómo probar login:** `POST /api/auth/logIn` con `{"userName": "...", "password": "..."}` devuelve `{token, id, userName, role}`. El frontend guarda el token en `localStorage` (`authToken`) y lo adjunta automáticamente vía interceptor.

**Credenciales de la cuenta admin quemada (solo dev local):** `admin` / `admin123` — cambiar el password real desde el propio panel de admin antes de usar esto en un entorno que no sea tu máquina local.

## Fase 2 — Bugs funcionales (hecho)

- [x] `InvoiceService`: agregado `@AllArgsConstructor` + campo `final` — el repositorio ya se inyecta (antes era `null`, rompía crear/buscar facturas).
- [x] `invoice.service.ts`: corregido el typo `htttp://` → `http://`.
- [x] `InvoiceController.create`: cambiado de `@GetMapping` con `@RequestBody` a `@PostMapping`.
- [x] `ProductController.get`: corregido `@GetMapping({"id"})` → `@GetMapping("/{id}")` (el `@PathVariable` ahora sí hace bind).
- [x] `ProductPriceControler` eliminado por completo: se confirmó que el frontend calcula el "precio sugerido" enteramente en el cliente (`home-inventory.component.ts` → `calculateSuggestedPrice`) y nunca llamó a `/api/products/formulas`. Era código muerto cuyo único endpoint reutilizaba `updateProduct` dentro de un GET (efecto secundario peligroso). Se eliminó en vez de arreglarlo.

**Verificado end-to-end:** crear factura vía `POST /api/invoice/create` ya no rompe (antes daba NPE por el repositorio nulo), `GET /api/product/{id}` devuelve 200 con el producto correcto, y `/api/products/formulas` ya no existe.

## Fase 3 — Configuración por entorno (hecho)

- [x] Creados `src/environments/environment.ts` (dev, `apiUrl: http://localhost:8080/api`) y `environment.prod.ts` (`apiUrl: /api`, pensado para detrás de un reverse proxy). `angular.json` ya tenía `fileReplacements` de la config `production` apuntando al environment correcto (se agregó); `ng serve` sigue usando la config `development` sin reemplazo.
- [x] Reemplazadas las URLs hardcodeadas en los 5 servicios que las tenían: `auth.service.ts`, `products.service.ts`, `invoice.service.ts`, `business.service.ts`, `user.service.ts` — todos arman su URL a partir de `environment.apiUrl` en vez de repetir `http://localhost:8080/...` (`shared.service.ts` no hace llamadas HTTP, no tenía nada que cambiar).

**Verificado:** `tsc --noEmit` sin errores, contenedor del frontend recompiló sin errores (hot-reload), y `docker exec dr-stock-client cat .../environment.ts` confirma que el contenedor sirve el archivo correcto.

## Fase 4 — DTOs y manejo de errores (hecho)

- [x] **DTOs en todos los controllers** — ya ninguno expone entidades JPA directamente en el request/response:
  - `Product`: `ProductRequest`, `ProductResponse`, `ProductBatchItem` (para `update-batch`).
  - `Invoice`: `InvoiceRequest`, `InvoiceResponse`.
  - `Business`: `BusinessRequest`, `BusinessResponse`.
  - `Account`/`Auth`: `AccountUpdateRequest`, `LoginRequest`, `SignUpRequest`, `SignUpResponse`, `ChangePasswordRequest`, `MessageResponse` (sumados a `AccountResponse`/`LoginResponse` de la Fase 1).
- [x] **Manejador de errores global** (`GlobalExceptionHandler` + `ErrorResponse`, `@RestControllerAdvice`): reemplaza todos los `try/catch` manuales y los `ResponseEntity.status(...).body(null)` dispersos por una respuesta JSON consistente `{timestamp, status, error, message, path}`. Mapea `EntityNotFoundException`→404, `IllegalStateException`/`UnsupportedOperationException`→409, `IllegalArgumentException`→400, cualquier otra excepción→500 (logueada con el stacktrace real en el servidor, nunca expuesta al cliente).
- [x] **Bug real encontrado y corregido**: `ProductService.findById` y `AccountService.findById` devolvían `null` en vez de lanzar excepción — los `catch (EntityNotFoundException e)` en los controllers nunca se ejecutaban, así que operar sobre un id inexistente producía un `NullPointerException` (500 crudo) en vez de un 404 limpio. Ahora `findById` lanza `EntityNotFoundException` de forma consistente en `ProductService`, `AccountService`, `AccountAuthService.changePassword`, `InvoiceService.findInvoice` y `BusinessService.getBusiness`.
- [x] **Bug real encontrado y corregido**: `POST /api/business/create` no existía en `BusinessController` — el frontend (`business.service.ts`) lo llamaba desde siempre pero el endpoint nunca estuvo mapeado, así que crear el negocio por primera vez estaba roto. Se agregó el endpoint.
- [x] Corregido de paso: `InvoiceRepository extends JpaRepository<Invoice, Integer>` cuando `Invoice.id` es `Long` — funcionaba por coerción implícita pero era un tipo incorrecto; ahora es `JpaRepository<Invoice, Long>` (y `InvoiceService`/`InvoiceController` usan `Long`).

**Verificado end-to-end con curl** contra los contenedores reales: Product (list/get/create/update/delete/update-batch, 404 en id inexistente), Invoice (create/get, 404 en id inexistente), Business (get/update, create-cuando-ya-existe → 409), Account (list/get/update/delete, doble-delete → 404 limpio en vez de NPE), Auth (login/create/changePassword con re-login usando la password nueva). No hizo falta tocar el frontend: todos los DTOs replican exactamente los campos que los `interface` de Angular ya esperaban.

## Fase 5 — Limpieza y mantenibilidad (hecho)

- [x] **`admin-controll.component.ts`: 338 → 249 líneas.** Se extrajo toda la lógica de negocio (formulario "Registrar/Actualizar Negocio") a un componente nuevo, `BusinessSettingsComponent` (`business-settings/`), montado como `<app-business-settings>`. El componente admin ahora solo maneja usuarios.
  - Bug real corregido en el camino: el botón "Guardar" del formulario de negocio llamaba siempre a `updateBusinessData()`, nunca a `createBusiness()` — así que crear el negocio por primera vez era imposible desde la UI aunque el backend lo soportara. Ahora usa `conditionalBusiness()`, que elige crear o actualizar según corresponda.
  - Bug real corregido en el camino: al crear el negocio exitosamente, el código ponía `businessAlreadyCreated = false` (al revés) y mostraba el alert `"Business already created"` en inglés en medio de una UI en español. Corregido a `true` y a un mensaje coherente.
- [x] **`invoices.component.ts`: 341 → 291 líneas.** Se extrajo toda la generación de PDF (jsPDF + jspdf-autotable + formato de moneda, ~70 líneas) a un `InvoicePdfService` (`service/invoice-pdf.service.ts`), inyectable y reutilizable. El componente ahora solo orquesta el carrito/factura y delega el render del PDF.
- [x] **Tests backend**: se agregó `spring-boot-starter-test` al `pom.xml` (faltaba — por eso `ApplicationTests.java` nunca había podido compilar, ver nota en Fase 0). Se agregaron `JwtServiceTest`, `ProductServiceTest` y `AccountAuthServiceTest` (JUnit 5 + Mockito, sin levantar contexto de Spring) cubriendo generación/expiración de JWT, y los `EntityNotFoundException` de la Fase 4. `./mvnw test` corre 12 tests, 0 fallos (incluyendo `ApplicationTests` que ahora sí compila y carga el contexto contra el Postgres de Docker).
- [x] **Tests frontend**: se agregaron `auth.guard.spec.ts` y `auth.interceptor.spec.ts` (Jasmine/Karma) cubriendo las dos piezas de seguridad de la Fase 1. `ng test` corre 6 tests, 0 fallos.
  - Bug real corregido en el camino: `angular.json` (config de `test`) apuntaba a un `scripts: ["./src/app/auth/auth.component.js"]` inexistente y a un `styles` con ruta absoluta rota (`/node_modules/...`) — `ng test` nunca había podido ejecutarse ni una sola vez en este proyecto. Se corrigieron ambas rutas.
  - De paso se arregló `app.component.spec.ts`, que fallaba por falta de `provideHttpClient()`/`provideRouter()` en el TestBed y por comparar contra un `<h1>` que no existe en el template real.

**Verificado end-to-end** tras el refactor de componentes: build de Docker de ambos servicios exitoso, login/negocio/productos probados con curl contra los contenedores reales sin regresiones.

---

## Notas de contexto (de la auditoría inicial)

- Stack: Spring Boot 3.3.2 + Hibernate/JPA + MariaDB (backend), Angular 17 standalone + SSR (frontend).
- `ddl-auto=update`: Hibernate genera/actualiza el esquema en runtime a partir de las entidades.
- `Business` usa patrón singleton-row (`id = 1` hardcodeado) — funciona pero es frágil.
