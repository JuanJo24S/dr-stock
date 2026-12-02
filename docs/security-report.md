# Informe de seguridad — DR Stock

Auditoría hecha sobre `main` (commit `24f59a5`) y corregida en la rama `refactor/full-skills-pass`.
Se revisó el código del backend (Spring Boot), el frontend (Angular), la configuración de Docker y
las migraciones, y se probó cada control contra un entorno local (`docker compose` + PostgreSQL 18)
y con pruebas de integración automatizadas (`ApiIntegrationTest`).

## Resumen

| Severidad | Hallazgos | Corregidos en este cambio | Requieren acción |
|---|---|---|---|
| Crítica | 3 | 3 | 1 (rotar secreto y contraseña en producción) |
| Alta | 5 | 5 | — |
| Media | 6 | 5 | 1 (migrar Angular) |
| Baja | 2 | 2 | — |

**La corrección más importante:** el precio, el total y el descuento de stock de cada venta los
decidía el navegador. Cualquier usuario podía registrar ventas con el precio que quisiera o fijar el
stock de cualquier producto con `PUT /api/product/update-batch`. Ahora el servidor registra la venta
completa con los precios de la base, descuenta el stock en la misma transacción con bloqueo de fila
y rechaza la sobreventa.

## Hallazgos (de mayor a menor)

| # | Control | Hallazgo (antes) | Severidad | Cómo se explotaba | Corrección | Estado |
|---|---|---|---|---|---|---|
| 1 | Secretos | El secreto JWT de desarrollo estaba en `application.properties`, `docker-compose.yml` y `.env.example`, y la app arrancaba con él si faltaba `JWT_SECRET` | Crítica | Con el secreto público se firman tokens de administrador válidos | Sin valor por defecto; la app no arranca sin `JWT_SECRET` (≥ 32 caracteres) y rechaza explícitamente el valor filtrado (`JwtTokenProvider`) | Corregido · **rotar en producción** |
| 2 | Autorización | Ventas, precios y stock calculados en el cliente: `POST /api/invoice/create` guardaba lo que llegaba y `PUT /api/product/update-batch` fijaba stock arbitrario | Crítica | Un usuario registra ventas a $0 o repone/vacía el inventario a mano | `POST /api/sales`: precios desde la base, `SELECT … FOR UPDATE` ordenado por id, descuento atómico, `CHECK (stock_amount >= 0)` como última barrera; se eliminó `update-batch` | Corregido |
| 3 | Sesiones | La cuenta sembrada `admin / admin123` estaba publicada (comentario de `V2__seed_data.sql`, historial del README) y nada obligaba a cambiarla | Crítica | Cualquiera entra como administrador en un entorno recién desplegado | V3 marca `must_change_password` en toda cuenta con ese hash; el servidor responde 403 `PASSWORD_CHANGE_REQUIRED` hasta que se cambie | Corregido · **cambiar ya en producción** |
| 4 | Fuerza bruta | Sin límite de intentos en el login | Alta | Adivinar contraseñas sin freno | `LoginThrottle`: ventana deslizante por usuario+IP y por IP (×4), 429 con `Retry-After`; IP real detrás del proxy vía `server.forward-headers-strategy` | Corregido |
| 5 | Sesiones | Los tokens seguían valiendo 24 h tras cambiar la contraseña, el rol o eliminar la cuenta (el rol iba dentro del token) | Alta | Una sesión robada sobrevive al cambio de contraseña; un usuario degradado sigue siendo admin | Token con `sub` = id y versión (`ver`); el filtro consulta la cuenta en cada petición y rechaza versiones viejas; el rol sale de la base. Vigencia por defecto 8 h | Corregido |
| 6 | Autorización | Cualquier usuario autenticado podía listar todas las cuentas (`GET /api/account`) y eliminar productos | Alta | Enumerar usuarios para atacarlos; borrar el catálogo | `/api/users/**` y `DELETE /api/products/**` solo `ADMIN`, decidido en `SecurityConfig` | Corregido |
| 7 | Enumeración | El login respondía 404 "User not found" o 401 "Invalid credentials" según el caso, con tiempos distintos | Alta | Saber qué usuarios existen | Respuesta única 401 `INVALID_CREDENTIALS`; con usuario inexistente se compara igual contra un hash señuelo | Corregido |
| 8 | Contraseñas | Las contraseñas asignadas por un administrador quedaban como definitivas | Alta | El administrador conoce la contraseña de todos | Cuentas nuevas y restablecidas exigen cambio en el primer ingreso; el cambio propio exige la contraseña actual | Corregido |
| 9 | Validación | Sin validación en el servidor: precios y stock negativos, textos sin límite | Media | Datos corruptos, inventario negativo | Bean Validation en cada DTO + reglas en el dominio + `CHECK`/`NOT NULL` en V3 | Corregido |
| 10 | Errores | El manejador devolvía `ex.getMessage()` de excepciones genéricas (`IllegalStateException`, `IllegalArgumentException`) | Media | Mensajes internos expuestos al cliente | Solo excepciones de dominio llevan mensaje; el resto responde 500 genérico; `server.error.include-message=never` | Corregido |
| 11 | CORS | `@CrossOrigin` sin restricción en cada controlador, además de la configuración global | Media | Cualquier sitio podía leer respuestas de la API con el token del usuario | Una sola fuente CORS con orígenes de `CORS_ALLOWED_ORIGINS`, compartida por el WebSocket; probado que un origen ajeno recibe 403 | Corregido |
| 12 | Cabeceras | Sin CSP ni cabeceras de seguridad | Media | Un XSS podría leer el token de `localStorage` | API: `default-src 'none'; frame-ancestors 'none'`, `nosniff`, `Referrer-Policy: no-referrer`. Frontend (nginx): CSP propia, `X-Frame-Options: DENY` | Corregido |
| 13 | Unicidad | Usuarios duplicados posibles (sin índice único) | Media | Dos cuentas con el mismo nombre; login ambiguo | Índice único `lower(user_name)`; V3 renombra duplicados existentes | Corregido |
| 14 | Docker | Contenedor del backend como root; base publicada en todas las interfaces | Baja | Mayor impacto ante una vulnerabilidad | Usuario sin privilegios; Postgres y la API publicados solo en `127.0.0.1` | Corregido |
| 15 | Logs | `SHOW_SQL=true` por defecto en compose | Baja | Datos de clientes en los logs | `false` por defecto en todos lados | Corregido |
| 16 | Dependencias | `npm audit` reporta avisos en paquetes de Angular 17 que sí llegan al navegador (`@angular/core`, `common`, `compiler`, `router`); se cierran migrando a Angular 20 | Media | Revisados uno por uno: la mayoría aplican a SSR, hidratación, `HttpTransferCache`, i18n o tokens XSRF, que la app no usa; los de sanitización (XSS) exigen enlazar datos del atacante a atributos SVG/MathML, a propiedades en enlaces de doble vía o a `host` de directivas, que la app tampoco hace | Se actualizó jsPDF 2.5 → 4.2, que arrastraba DOMPurify, canvg y fflate vulnerables. Lo de Angular queda para la migración mayor | Pendiente |

## Riesgos aceptados

- **Token en `localStorage`.** El frontend (Render) y la API (Render) viven en dominios distintos, así
  que una cookie `HttpOnly` exigiría `SameSite=None` y protección CSRF. Se mitiga con CSP estricta,
  vigencia de 8 h y revocación por versión. Revisar si ambos pasan a un mismo dominio.
- **Límite de intentos en memoria.** Con una sola instancia basta; con varias, cada una lleva su
  cuenta. Si se escala, mover el contador a la base o a Redis.

## Claves y contraseñas a rotar

1. **`JWT_SECRET` de producción (Render).** Si alguna vez tomó el valor por defecto, cualquiera pudo
   firmar tokens. Generar uno nuevo con `openssl rand -base64 48` y cargarlo en las variables del
   servicio en Render. Lo hace el dueño de la cuenta de Render. Rotarlo cierra todas las sesiones.
2. **Contraseña de `admin` en producción.** Si sigue siendo la sembrada, cambiarla **antes** de
   desplegar esta versión (tras el despliegue el servidor obliga a cambiarla, pero quien entre primero
   la elige).
3. **Contraseña de la base de producción.** No estaba en el repositorio; no requiere rotación salvo
   que se haya compartido.

## Qué no se revisó

- La consola de Render: variables cargadas, quién tiene acceso, copias de seguridad de la base y si
  se han probado restaurar.
- Cabeceras del frontend desplegado en Render: la CSP vive en la imagen nginx; si Render sirve el
  frontend como sitio estático, hay que definir las mismas cabeceras en su configuración.
- 2FA para administradores y protección contra bots (captcha): no implementados; el límite de
  intentos cubre el caso principal.
- Pruebas de penetración externas.
