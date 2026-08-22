# Rediseño de UI: migración a Tailwind, sistema centralizado y eliminación de SSR

> Rama `restructure-ui-design` · 36 archivos · +2568 / −2850 líneas

## Resumen

Se reemplaza Bootstrap por Tailwind, se centraliza todo el estilo en un único sistema de diseño y se rediseñan las 7 pantallas para que ocupen exactamente el viewport (sin scroll de página). En el camino se corrigieron 5 bugs, incluido el **doble render de la pantalla de login en cada recarga**, cuya causa raíz era SSR.

| | Antes | Ahora |
|---|---|---|
| Framework CSS | Bootstrap 5 | Tailwind 3 |
| CSS disperso por componente | **832 líneas** en 7 archivos | **0 líneas** |
| Sistema de diseño central | 1 línea (vacío) | **281 líneas · ~50 clases** |
| Alto de la barra de navegación | 2 filas + separador | **1 fila (64px)** |
| Scroll | De página completa | Regiones internas |
| Renderizado | SSR + prerender | SPA |
| Bundle inicial | — | 414 kB (97.6 kB transferidos) |
| Tests | 6 | **8** |

---

## 1. Sistema de diseño centralizado

El pedido explícito fue poder **editar un botón en un solo lugar y que cambie en toda la app**. Todo el estilo compartido vive ahora en `src/styles.css` como clases de componente (`@layer components`), no repartido en cada plantilla:

| Grupo | Clases |
|---|---|
| Layout de página | `.page` `.page-header` `.page-title` `.page-subtitle` `.page-body` |
| Botones | `.btn-primary` `.btn-secondary` `.btn-danger` `.btn-success` `.btn-warning` `.btn-ghost` + modificadores `.btn-sm` `.btn-icon` |
| Superficies | `.card` `.card-fill` `.card-header` `.card-body` `.card-scroll` |
| Indicadores | `.stat-grid` `.stat-tile` `.stat-icon` `.stat-label` `.stat-value` |
| Formularios | `.field-label` `.field-input` `.field-icon` `.field-input-icon` `.field-hint` |
| Tablas | `.table-shell` `.table-base` `.num` `.table-empty` |
| Estados | `.badge-success` `.badge-warning` `.badge-danger` `.badge-neutral` `.badge-brand` |
| Modales | `.modal-overlay` `.modal-panel` `.modal-header` `.modal-close` `.modal-body` `.modal-footer` |
| Navegación | `.nav-link` `.nav-link-active` |
| Otros | `.autocomplete-panel` `.autocomplete-item` `.ngx-pagination` |

**Los 7 archivos CSS de componente quedaron en 0 líneas.** Nada de estilo compartido vive fuera del sistema.

### Paleta

- **`brand`** (teal, 11 pasos) reemplaza el azul por defecto de Bootstrap; **`accent`** (rosa) disponible para acentos puntuales.
- **`status`** es una paleta reservada (`good` `warning` `serious` `critical`) que nunca se usa como color decorativo. **Todo estado combina color + ícono + etiqueta**, nunca color solo — así el stock sigue siendo legible para daltonismo, impresión en blanco y negro o `forced-colors`.
- Las columnas numéricas usan `tabular-nums` (`.num`) para que las cifras queden alineadas verticalmente.

### Detalle de orden en la cascada

Los modificadores `.btn-sm` / `.btn-icon` se definen **después** de las variantes de color a propósito: al combinarse (`class="btn-danger btn-sm"`) deben ganar la cascada. Definidos antes, el padding grande se imponía por orden de aparición.

---

## 2. Rediseño por pantalla

Todas las pantallas pasan a **alto completo con scroll interno**: la app ocupa el viewport y solo scrollean las regiones que lo necesitan.

| Pantalla | Cambio |
|---|---|
| **App shell** | `h-screen` con `overflow-hidden`; el contenido de ruta llena el alto restante |
| **Navbar** | De 2 filas + separador a **1 fila de 64px** — era la causa principal del scroll. Marca la ruta activa y colapsa etiquetas en pantallas chicas |
| **Inventario** | Tabla a ancho completo + **4 indicadores KPI** (productos, valor de inventario, stock bajo, sin stock) + **buscador de tabla que no existía**. El formulario pasó a modal, con botón *Editar* por fila |
| **Ventas** | Reconvertido en **punto de venta**: catálogo buscable a la izquierda, cliente + carrito a la derecha con total siempre visible |
| **Gestión** | Indicadores de reposición + tabla ordenada por criticidad |
| **Administración** | Alto completo, buscador de usuarios, feedback inline en vez de `alert()` |
| **Negocio** | Estado *Configurado*, feedback de guardado y spinner en vez de `alert()` |
| **Login** | Íconos dentro de los campos, mostrar/ocultar contraseña, estado de carga |

Además: estados vacíos y de carga consistentes en todas las tablas (antes aparecían simplemente vacías).

---

## 3. El bug del doble render

**Síntoma:** al recargar cualquier página, se veía por un instante la pantalla de login y después la página real.

**Causa raíz:** el JWT vive en `localStorage`, que **solo existe en el navegador**. En el servidor, `authGuard` → `isLoggedIn()` → `getToken()` devolvía `null`, así que el guard redirigía a `/auth` y **el servidor renderizaba la pantalla de login para toda ruta protegida**. Después el cliente hidrataba, encontraba el token y dibujaba la página correcta. Ese intercambio era el parpadeo.

Comprobado pidiendo la ruta protegida directamente al servidor:

```
# ANTES
$ curl -s localhost:4200/home-inventory | grep -o "Inicia sesión"
Inicia sesión          ← el servidor devolvía el login

# AHORA
$ curl -s localhost:4200/home-inventory | grep -o "<app-root></app-root>"
<app-root></app-root>  ← shell de la SPA, el cliente resuelve la ruta
```

### Decisión de arquitectura: se eliminó SSR

El servidor **nunca puede saber** si el usuario está autenticado, porque el token no viaja en cookie. Cualquier HTML que produzca para una ruta protegida es una adivinanza que resulta errada para todo usuario con sesión. Razones para quitarlo en vez de intentar conservarlo:

- La app es **interna y 100% autenticada** → SSR no aporta SEO.
- **Todos los datos cargan del lado del cliente** tras autenticar → el SSR no renderizaba contenido útil.
- Las llamadas HTTP del SSR apuntaban a `http://localhost:8080`, que **desde el contenedor del frontend no alcanza al backend** (allí es `backend:8080`) → el fetch de SSR ya estaba roto.

La alternativa para conservarlo sería mover el token a una cookie legible por el servidor, lo que implica cambios en el backend y manejo de CSRF. **Si se prefiere ese camino, el cambio es reversible.**

Archivos eliminados: `server.ts`, `src/main.server.ts`, `src/app/app.config.server.ts`. `dist/` ahora contiene solo `browser/`.

---

## 4. Bugs corregidos

| # | Bug | Impacto |
|---|---|---|
| 1 | **SSR renderizaba el login en toda ruta protegida** | Doble render visible en cada recarga (arriba) |
| 2 | **`isNavVisible = true` por defecto** | El navbar parpadeaba sobre el login. Además el componente se suscribía a *todos* los eventos del router, no solo `NavigationEnd`, leyendo `router.url` cuando aún tenía la URL **anterior** |
| 3 | **Token expirado dejaba la app rota en silencio** | A las 24h todo devolvía 403: tablas vacías, sin explicación y sin volver al login. El interceptor ahora cierra sesión y redirige con aviso *"Tu sesión expiró"*, excluyendo el login (donde un 401 solo significa credenciales inválidas) |
| 4 | **`cantCounterArray` desincronizado** | Array paralelo indexado por posición: `removeProduct()` solo filtraba `selectedProduct` y `clearFinalFields()` nunca lo reseteaba (crecía entre ventas). **Se descontaba del inventario una cantidad equivocada.** Eliminado: la cantidad se lee de la línea del carrito |
| 5 | **Producto duplicado rompía la tabla** | Agregar dos veces el mismo producto generaba ids repetidos → `@for … track product.id` lanza error de claves duplicadas. Ahora acumula en la misma línea y valida el stock contra lo ya cargado |
| 6 | **Descuento de stock optimista** | Se mutaba la lista local antes de los `PUT`; si uno fallaba, la vista mostraba un descuento que el servidor nunca guardó. Ahora espera con `forkJoin` y recarga desde el backend, avisando en caso de error |
| 7 | **`getUserData()` inalcanzable** | Duplicado en `navigator` e `home-inventory`: solo se llamaba si faltaba `userId` en `localStorage`, pero adentro leía esa misma clave vacía y salía por el `return` |

El #7 se resolvió moviendo el estado de sesión **detrás de `AuthService`** (`getUserName()`, `getRole()`, `isAdmin()`), que es quien ya lo escribía al iniciar sesión. Los componentes dejaron de tocar `localStorage` directamente.

---

## 5. Dependencias eliminadas

| Paquete | Motivo |
|---|---|
| `bootstrap` | Reemplazado por Tailwind |
| `@angular/material` | **Estaba instalado pero no se usaba en ningún componente** |
| `@angular/ssr`, `@angular/platform-server`, `express`, `@types/express` | SSR eliminado |

Se conserva `bootstrap-icons` únicamente como fuente de íconos (`bi bi-*`), independiente del framework CSS.

---

## Cómo probar

```bash
docker compose up -d --build     # db + backend + frontend
```

- Frontend `http://localhost:4200` · Backend `http://localhost:8080`
- Credenciales: `admin` / `admin123`
- Tests: `cd Dr.Stock-Client && npx ng test --watch=false --browsers=ChromeHeadless`

**Para verificar el fix del doble render:** recargar cualquier página estando logueado — ya no debe aparecer el login por un instante.

## Verificación realizada

- `tsc --noEmit` sin errores
- `ng build --configuration production` correcto — 414 kB inicial (97.6 kB transferidos), `dist/` sin bundle de servidor
- **8/8 tests** (se agregaron 2 para el manejo de sesión expirada)
- Contenedores reconstruidos y recompilando sin errores
- Las 5 rutas devuelven el shell de la SPA, ninguna pre-renderiza el login
- Backend respondiendo 200 en `/api/product` y `/api/business`

## Pendiente (fuera de esta rama)

- Sacar `application.properties` del repo (hoy sin secretos reales, pero sigue trackeado)
- Rotar la contraseña de MariaDB expuesta en el historial de git antes del refactor anterior
- `npm audit` reporta vulnerabilidades en dependencias transitivas de Angular 17
