# Informe de release — Dr.Stock

Rama `refactor/full-skills-pass` · 2 de diciembre de 2026 · stack completo de `docker compose`
(PostgreSQL 18, API Spring Boot 3.5, nginx con Angular 17) en un equipo local. No hay staging: las
pruebas que escriben datos y la de carga se corrieron en local; Render no se tocó.

## Decisión

**Go técnico; no-go para usarla con clientes reales** hasta cerrar los dos bloqueantes legales de
[`launch-checklist.md`](launch-checklist.md): autorización del cliente para guardar sus datos y
aviso de privacidad (Ley 1581). El código, la seguridad y el rendimiento no bloquean.

## 1. Pruebas automáticas

| Suite | Resultado |
|---|---|
| Backend: unidad, integración con PostgreSQL real (Testcontainers) y migración V3 sobre datos heredados | 77 de 77 |
| Frontend: Karma con Chrome Headless | 115 de 115 |

## 2. Prueba de humo (`scripts/smoke-test.sh`)

**17 de 17.** Estado y base conectada; 401 sin token y con credenciales falsas; ingreso del
administrador con el cambio obligatorio de la contraseña inicial; listar, crear, consultar y borrar
productos; venta de 2 unidades con el total calculado por el servidor y el stock descontado;
sobreventa rechazada con 409; historial de ventas y datos del negocio.

## 3. Flujos de punta a punta (Playwright)

**26 de 26** sobre el código final: 6 flujos en 3 dispositivos y 8 revisiones de accesibilidad.

| Flujo | Escritorio (Chromium) | Android (Pixel 7) | iPhone 15 (WebKit) |
|---|---|---|---|
| Credenciales incorrectas: el mensaje no delata si falló el usuario o la contraseña | ✅ | ✅ | ✅ |
| Cuenta nueva: crea su contraseña antes de usar la aplicación, y un usuario sin rol de administrador no entra a `/admin/usuarios` | ✅ | ✅ | ✅ |
| Crear un producto y encontrarlo con el buscador; el servidor guarda lo escrito y calcula el estado "stock bajo" | ✅ | ✅ | ✅ |
| El formulario de producto no deja guardar datos inválidos | ✅ | ✅ | ✅ |
| Vender descuenta el stock y entrega el recibo en PDF | ✅ | ✅ | ✅ |
| Otro vendedor se lleva el stock: la venta no se registra y se explica por qué | ✅ | ✅ | ✅ |

Cada prueba crea sus propios datos por la API. Las trazas se guardan solo cuando una prueba falla
(`e2e/test-results`, ignorado por Git); en la corrida final no hubo ninguna.

Las capturas del README se regeneraron con la misma suite (proyecto `capturas`).

### Errores que encontraron estas pruebas (corregidos en la rama)

| Error | Causa | Corrección |
|---|---|---|
| Entrando por `http://127.0.0.1:4200` el ingreso fallaba con "Invalid CORS request" | nginx enviaba `X-Forwarded-Proto` sin `X-Forwarded-Port`; Spring asumía el puerto 80, el `Origin` del navegador (…:4200) no coincidía y la petición se trataba como de otro origen | nginx reenvía el puerto que ve el navegador. Comprobado: mismo origen 200 desde `127.0.0.1` y `localhost`, origen ajeno 403, WebSocket 101 |
| Ese error se mostraba al usuario como `Unexpected token 'I'… is not valid JSON` | Con `withFetch()`, una respuesta que no es JSON llega con el `SyntaxError` del parseo como cuerpo y se tomaba su `message` | Se ignoran los cuerpos que son errores de parseo y se muestra el texto de respaldo de cada pantalla (prueba unitaria nueva) |
| En el iPhone el carrito se abría aplastado (101 px de alto, la lista de productos en 32 px) | `flex: 1` (base 0 %) en el cuerpo de un diálogo sin alto fijo: Safari lo encoge casi a cero | `flex: 1 1 auto`. Medido en WebKit: la hoja queda igual que en Chromium (345 px, cuerpo de 276 px) |
| Al recrear solo el contenedor de la API, nginx respondía 502 hasta reiniciarlo | nginx resolvía la dirección de `backend` una sola vez, al arrancar | nginx la pide al DNS de Docker en cada petición. Comprobado: la API cambió de IP (172.20.0.3 → 172.20.0.5) y nginx siguió respondiendo 200 sin reiniciarse |

## 4. Accesibilidad (axe, WCAG 2.1 AA)

**Ninguna violación seria ni crítica** en las 8 páginas: `/ingresar` e `/info` sin sesión, e
`/inventario`, `/ventas`, `/ventas/historial`, `/reposicion`, `/admin/usuarios` y `/admin/empresa`
con sesión de administrador (reglas `wcag2a`, `wcag2aa`, `wcag21a` y `wcag21aa`, en escritorio).
axe no cubre todo: el orden del foco, la lectura con lector de pantalla y el contraste de estados
que solo aparecen al interactuar siguen pidiendo una revisión manual.

## 5. Carga (k6, `tests/load/api-load.js`)

Perfil `average`: sube a 20 usuarios en 30 s, se mantiene 1 minuto y baja. Cada usuario consulta el
catálogo y registra ventas sobre un producto con stock de sobra, creado y borrado por la prueba.

| Métrica | Objetivo | Resultado |
|---|---|---|
| Peticiones fallidas | < 1 % | 0 % |
| p95 del catálogo | < 300 ms | 11,73 ms |
| p95 de la venta | < 500 ms | 29,29 ms |
| Peticiones totales | — | 1.131 (la más lenta: 738 ms) |

No se llegó a un punto de quiebre con 20 usuarios. El perfil `stress` (60 usuarios) queda listo para
correrlo en staging, que es donde tiene sentido: en local la API, la base y k6 comparten la misma
máquina y los números son solo orientativos.

## 6. Problemas conocidos que se aceptan en este release

| Problema | Impacto | Responsable |
|---|---|---|
| Flyway 11 avisa que PostgreSQL 18 es más nuevo que la versión que soporta oficialmente | Ninguno observado: las migraciones V1–V3 y las pruebas pasan sobre 18 | Backend: actualizar Flyway cuando lo soporte o fijar `postgres:17` |
| `npm audit` reporta avisos en paquetes de Angular 17 que llegan al navegador (`@angular/core`, `common`, `compiler`, `router`) | Revisados: aplican a funciones que la app no usa (SSR, hidratación, i18n, XSRF) o a enlaces de datos que no hace. Ver el hallazgo 16 de [`security-report.md`](security-report.md) | Frontend: migrar a Angular 20 |
| En Render el frontend no pasa por este nginx | Las cabeceras de seguridad (CSP, `X-Frame-Options`…) hay que declararlas en Render | Despliegue |
| Dos peticiones simultáneas con la misma `Idempotency-Key` | La segunda recibe 409 en vez de la venta ya registrada; la venta nunca se duplica | Backend, baja prioridad |
| Facturas heredadas migradas a ventas | El total se recalcula como precio unitario × cantidad de cada línea | Aceptado: así se calculaba antes |
