# Dr.Stock

Sistema de gestión de inventario y punto de venta para pequeños negocios. Lleva el control de
productos y stock, registra ventas con recibo en PDF, avisa qué productos reponer y administra las
cuentas que acceden al sistema.

**Stack:** Angular 17 + Tailwind · Spring Boot 3.5 + Java 17 · PostgreSQL 18 · Flyway · Docker

---

# La aplicación

## Ingreso

![Pantalla de ingreso](images/login.png)

No hay registro público: las cuentas las crea un administrador. Toda cuenta nueva, o con una
contraseña asignada por otra persona, debe **crear su propia contraseña en el primer ingreso**; hasta
hacerlo, el servidor no le deja usar nada más. La sesión dura una jornada (8 horas) y se cierra sola
si la contraseña o la cuenta cambian.

Tras varios intentos fallidos el ingreso se bloquea unos minutos y la pantalla dice cuánto esperar.
El mensaje de error es siempre el mismo, exista o no el usuario.

## Inventario

![Pantalla de inventario](images/inventory.png)

Indicadores del negocio (productos, valor del inventario, por agotarse y agotados), una tabla con
buscador por nombre, categoría o proveedor y filtros por estado de stock. Cada producto tiene su
propio **stock mínimo**: por debajo de él se marca como bajo, y en cero como agotado. El estado lo
calcula el servidor.

![Formulario de producto](images/create-product.png)

El formulario incluye una calculadora de precio sugerido a partir del costo y el margen. Crear y
editar productos está abierto a todas las cuentas; eliminarlos, solo a administradores.

## Ventas

![Punto de venta](images/invoices.png)

Catálogo buscable a la izquierda y carrito a la derecha (en el celular, en una hoja inferior). Al
registrar la venta, **el servidor** toma los precios de la base, descuenta el stock en la misma
transacción y rechaza la venta si otro vendedor se llevó las unidades mientras tanto; el carrito se
conserva y marca la línea que falta. Un doble clic o un corte de red no registran la venta dos veces.

El recibo en PDF se arma con la venta que devolvió el servidor y se puede volver a descargar desde
el **historial de ventas**.

## Reposición

![Pantalla de reposición](images/management.png)

Los productos agotados y con stock bajo, del más urgente al menos urgente, con una cantidad
sugerida para el pedido.

## Administración

![Usuarios](images/admin-control-users.png)

Solo para administradores: crear cuentas, cambiar su rol, asignar una contraseña temporal y
eliminarlas. Nadie puede eliminarse a sí mismo ni dejar el sistema sin administradores.

![Nuevo usuario](images/create-user.png)

| Acción | Usuario | Administrador |
|---|---|---|
| Ver inventario, vender, ver historial y reposición | ✅ | ✅ |
| Crear y editar productos | ✅ | ✅ |
| Eliminar productos | ❌ | ✅ |
| Crear, editar y eliminar cuentas; asignar contraseñas temporales | ❌ | ✅ |
| Ver los datos del negocio (encabezan el recibo) | ✅ | ✅ |
| Editar los datos del negocio | ❌ | ✅ |

Los permisos se verifican en el servidor: ocultar un botón no basta.

![Datos del negocio](images/admin-control-enterprise.png)

---

# Detalles técnicos

## Arquitectura

```
Angular (SPA) ──HTTP + JWT──> Spring Boot API ──JPA──> PostgreSQL
              <──WebSocket───  (estado del servicio)
```

El backend está organizado por **módulos** (`account`, `product`, `sale`, `business`, `health`) y
cada uno en capas **hexagonales**:

```
com.drstock.<módulo>
├── domain/          Reglas del negocio. Java puro, sin Spring ni JPA.
├── application/     Casos de uso. Dependen de puertos (interfaces) del dominio.
├── infrastructure/  Adaptadores: JPA, BCrypt, JWT, configuración de beans.
└── interfaces/      Controladores REST y DTOs de entrada y salida.
```

`com.drstock.shared` reúne lo transversal: errores del dominio, formato único de errores HTTP,
seguridad (filtro JWT, reglas de acceso, CORS) y la configuración (`AppProperties`, único lector de
variables de entorno, validado al arrancar).

El frontend está organizado en `core/` (clientes de la API, sesión, guardas, formato es-CO/COP),
`features/` (una carpeta por pantalla), `layout/` y `shared/ui/` (diálogo nativo, avisos, estados de
carga, vacío y error).

### Sesión

1. `POST /api/auth/login` compara contra el hash BCrypt. Si falla, la respuesta es la misma exista o
   no el usuario, y los intentos se limitan por usuario e IP.
2. El token (HS512) lleva el id de la cuenta y una **versión**. Cambiar la contraseña sube la versión
   y revoca los tokens anteriores.
3. En cada petición el filtro consulta la cuenta: si ya no existe o la versión no coincide, la
   sesión se rechaza. El rol sale de la base, no del token.
4. Si la cuenta debe cambiar su contraseña, toda la API responde `403 PASSWORD_CHANGE_REQUIRED`
   salvo el cambio de contraseña.

## API

Todas las rutas requieren `Authorization: Bearer <token>` salvo las públicas. Los errores siempre
tienen el mismo formato: `{ status, code, message, fieldErrors?, details? }`, con `message` listo
para mostrar.

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/health` | público | Estado del servicio y de la base |
| WS | `/ws/health` | público | El mismo estado, con latido cada 25 s |
| POST | `/api/auth/login` | público | Ingresar |
| GET | `/api/auth/me` | sesión | Cuenta actual |
| PUT | `/api/auth/password` | sesión | Cambiar la contraseña propia (devuelve un token nuevo) |
| GET | `/api/products` | sesión | Listar productos (con `stockLevel`: `OK`, `LOW`, `OUT`) |
| GET | `/api/products/{id}` | sesión | Consultar producto |
| POST | `/api/products` | sesión | Crear producto |
| PUT | `/api/products/{id}` | sesión | Editar producto |
| DELETE | `/api/products/{id}` | ADMIN | Eliminar producto |
| POST | `/api/sales` | sesión | Registrar venta (`Idempotency-Key` opcional) |
| GET | `/api/sales?limit=50` | sesión | Últimas ventas (máximo 200) |
| GET | `/api/sales/{id}` | sesión | Consultar venta |
| GET | `/api/business` | sesión | Datos del negocio |
| PUT | `/api/business` | ADMIN | Guardar datos del negocio |
| GET | `/api/users` | ADMIN | Listar cuentas |
| POST | `/api/users` | ADMIN | Crear cuenta (con contraseña temporal) |
| PUT | `/api/users/{id}` | ADMIN | Cambiar nombre y rol |
| PUT | `/api/users/{id}/password` | ADMIN | Asignar contraseña temporal |
| DELETE | `/api/users/{id}` | ADMIN | Eliminar cuenta |

## Datos y migraciones

Flyway aplica las migraciones de `dr.StockApi/src/main/resources/db/migration` al arrancar; Hibernate
solo valida que el esquema coincida.

| Migración | Contenido |
|---|---|
| `V1__initial_schema.sql` | Tablas originales |
| `V2__seed_data.sql` | Cuenta `admin`, negocio de ejemplo y catálogo de muestra |
| `V3__sales_and_hardening.sql` | Tablas `sale` y `sale_line`; restricciones (`NOT NULL`, `CHECK`, usuario único); versión de token y cambio obligatorio de contraseña; stock mínimo por producto; copia las facturas antiguas al historial de ventas |

V3 limpia antes los datos que la versión anterior permitía (nulos, negativos, roles escritos de
varias formas, usuarios repetidos), y hay una prueba que la corre sobre datos así (`MigrationV3Test`).
Las tablas antiguas `client` e `invoice` se conservan intactas.

**Primer ingreso:** usuario `admin`, contraseña inicial `admin123`. El sistema obliga a cambiarla
antes de dejar hacer cualquier otra cosa.

## Cómo ejecutarlo

Requiere Docker. En Windows, la CLI de Docker dentro de WSL funciona mejor que Docker Desktop.

```bash
cp .env.example .env
# Llenar en .env: POSTGRES_PASSWORD (cualquier valor local) y JWT_SECRET:
openssl rand -base64 48
docker compose up -d --build
```

| Servicio | Dirección |
|---|---|
| Aplicación | http://localhost:4200 |
| API (directa) | http://localhost:8080/api/health |
| PostgreSQL | `localhost:5432` |

Si algún puerto está ocupado, cámbialo en `.env` (`FRONTEND_PORT`, `API_PORT`, `POSTGRES_PORT`). En
Docker, nginx sirve el frontend y reenvía `/api` y `/ws` al backend, así que la aplicación y la API
comparten origen.

```bash
docker compose logs -f backend     # ver logs
docker compose down                # detener (con -v borra también los datos)
```

## Pruebas

| Qué | Comando | Cubre |
|---|---|---|
| Backend | `cd dr.StockApi && ./mvnw test` | 77 pruebas: dominio, casos de uso, JWT, estado del servicio y, con Testcontainers, la API completa contra PostgreSQL real y la migración V3 |
| Frontend | `cd Dr.Stock-Client && npx ng test --watch=false --browsers=ChromeHeadless` | 115 pruebas unitarias |
| Extremo a extremo | `cd e2e && npm install && npx playwright test` | Ingreso, cambio obligatorio de contraseña, permisos, inventario, venta con recibo y venta sin stock, en escritorio (Chromium), Android (Pixel 7) e iPhone (WebKit), más accesibilidad con axe. `CAPTURE_SCREENSHOTS=1 npx playwright test --project=capturas` regenera las capturas de este README |
| Humo | `ADMIN_PASSWORD=... ./scripts/smoke-test.sh` | Estado, sesión, permisos, producto y venta contra un entorno levantado |
| Carga | `docker run --rm -i --network host -e USERNAME=admin -e PASSWORD=... grafana/k6 run - < tests/load/api-load.js` | Catálogo y ventas con 20 usuarios simultáneos |

Las pruebas del backend necesitan Docker (Testcontainers). Las de extremo a extremo, humo y carga
escriben datos: se corren en local o staging, nunca en producción. Variables: `BASE_URL` y
`E2E_ADMIN_PASSWORD` para Playwright; `BASE_URL`, `ADMIN_PASSWORD` y `NEW_ADMIN_PASSWORD` para la de
humo.

## Configuración

Todo lo que cambia entre entornos se define por variables de entorno; la plantilla documentada está
en [`.env.example`](.env.example). Sin `JWT_SECRET` (mínimo 32 caracteres) la API no arranca.

| Variable | Por defecto | Descripción |
|---|---|---|
| `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASSWORD` | `localhost` `5432` `dr_stock` `dr_stock` — | Conexión a PostgreSQL |
| `JWT_SECRET` | — (obligatoria) | Clave de firma de los tokens |
| `JWT_EXPIRATION_MS` | `28800000` (8 h) | Vigencia de la sesión |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | Orígenes del frontend, separados por coma |
| `LOGIN_THROTTLE_MAX_ATTEMPTS` | `5` | Intentos fallidos por usuario e IP antes de bloquear |
| `LOGIN_THROTTLE_WINDOW` | `15m` | Ventana en la que se cuentan los intentos |
| `DB_CONNECTION_TIMEOUT_MS` | `5000` | Espera máxima por una conexión |
| `FLYWAY_ENABLED` | `true` | Aplicar migraciones al arrancar |
| `SHOW_SQL` | `false` | Registrar el SQL (solo para depurar) |
| `FORWARD_HEADERS_STRATEGY` | `native` | Cómo leer la IP real detrás del proxy |
| `PORT` | `8080` | Puerto de escucha |

En el frontend la URL de la API se compila en el bundle: `environment.prod.ts` (despliegue en
Render) y `environment.docker.ts` (`/api`, detrás del nginx de Docker).

## Despliegue en Render

El backend despliega la imagen de `dr.StockApi/Dockerfile` (usuario sin privilegios, `healthcheck`
en `/api/health`). Antes de desplegar esta versión:

1. Definir `JWT_SECRET` propio en las variables del servicio (ya no hay valor por defecto).
2. Confirmar que `CORS_ALLOWED_ORIGINS` tiene el dominio exacto del frontend.
3. Si la cuenta `admin` de producción conserva la contraseña inicial, cambiarla antes de desplegar.

Detalles en [`docs/security-report.md`](docs/security-report.md) y
[`docs/release-report.md`](docs/release-report.md).

## Estructura

```
dr-stock/
├── dr.StockApi/                     Backend (Spring Boot)
│   └── src/main/java/com/drstock/
│       ├── account/  product/  sale/  business/  health/
│       │   └── domain/ application/ infrastructure/ interfaces/
│       └── shared/                  config, domain, security, web
├── Dr.Stock-Client/                 Frontend (Angular)
│   ├── src/app/  core/  features/  layout/  shared/
│   └── nginx/                       Configuración del contenedor
├── e2e/                             Pruebas de extremo a extremo (Playwright + axe)
├── scripts/smoke-test.sh            Prueba de humo de la API
├── tests/load/api-load.js           Prueba de carga (k6)
├── docs/                            Informes de seguridad, release y lanzamiento
├── images/                          Capturas del README
└── docker-compose.yml
```
