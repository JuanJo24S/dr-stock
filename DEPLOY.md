# Despliegue

Referencia de las variables de entorno del backend. Todo lo que cambia entre
local y producción está parametrizado: **no hace falta tocar código para desplegar.**

---

## Backend — variables de entorno

### Obligatorias en producción

| Variable | Ejemplo | Notas |
|---|---|---|
| `DB_HOST` | `dpg-xxxx.oregon-postgres.render.com` | Hostname de la base |
| `DB_PORT` | `5432` | |
| `DB_NAME` | `dr_stock` | |
| `DB_USER` | `dr_stock_user` | |
| `DB_PASSWORD` | `••••••` | |
| `JWT_SECRET` | `openssl rand -base64 48` | Mínimo 32 caracteres (ver abajo) |
| `CORS_ALLOWED_ORIGINS` | `https://mi-front.onrender.com` | Dominio exacto del frontend |

### Opcionales (tienen valor por defecto)

| Variable | Default | Para qué |
|---|---|---|
| `PORT` | `8080` | **Render la inyecta sola**, no hay que definirla |
| `JWT_EXPIRATION_MS` | `86400000` (24 h) | Vigencia del token |
| `DDL_AUTO` | `update` | `update` \| `validate` \| `none` |
| `SHOW_SQL` | `false` | Log del SQL generado |

---

## Tres cosas que hay que tener en cuenta

### 1. El backend no lee las variables `POSTGRES_*`

En el `.env` local hay `POSTGRES_DB`, `POSTGRES_USER`, etc. **Esas las consume
docker-compose** para crear el contenedor de la base; docker-compose las traduce
a las `DB_*` que sí lee la aplicación.

En Render hay que cargar los nombres **`DB_*`**, tomando los valores del panel de
la base de datos (Hostname, Port, Database, Username, Password).

> Si la base está en la misma región de Render, usar el **hostname interno**:
> es más rápido y no sale a internet.

### 2. El `JWT_SECRET` se genera una vez y no se vuelve a tocar

**No debe generarse solo en cada arranque.** El secreto firma los tokens: si
cambia, todos los tokens emitidos dejan de valer. Generarlo al arrancar
significaría cerrar la sesión de todos los usuarios en cada reinicio o deploy
—y en planes que duermen el servicio por inactividad, eso pasa seguido—. Además,
con más de una instancia cada una firmaría distinto y el login funcionaría de
forma aleatoria.

Se genera **una sola vez** y se carga como variable de entorno, donde queda
persistida entre deploys:

```bash
openssl rand -base64 48
```

La clave de firma se **deriva** del secreto con SHA-512, así que sirve cualquier
longitud a partir de 32 caracteres: siempre se firma con HS512, sin importar el
largo del valor que se cargue. Por debajo de 32 la aplicación falla al arrancar
con un mensaje explícito.

Si se despliega sin definir la variable, arranca con el secreto de desarrollo
—que está publicado en este repositorio— y lo advierte en el log de arranque:

```
ATENCION: se esta usando el JWT_SECRET de desarrollo, que esta
publicado en el repositorio. Cualquiera puede falsificar tokens.
```

### 3. La base arranca vacía: hay que sembrar el usuario admin

`DDL_AUTO=update` hace que Hibernate cree las tablas, pero **`init_db.sql` no se
ejecuta en Render** — ese script solo lo corre el contenedor de Postgres local.

Sin datos, no existe la cuenta `admin`, y como `POST /api/auth/create` exige rol
ADMIN, **no habría forma de crear el primer usuario**. Hay que insertarlo a mano
una vez, conectándose a la base de Render:

```sql
INSERT INTO account (user_name, role, password, created_at)
VALUES ('admin', 'Admin',
        '$2a$10$imhVcbVnfLsqvUePS5Wrx.8/DP4WdBcV4iLSFdu8tQN4vv4zIRHx2',
        NOW());
```

Ese hash corresponde a la contraseña `admin123`: **cambiarla desde el panel de
administración apenas se entre por primera vez.**

El negocio también arranca sin configurar; se completa desde
*Administración → Empresa*, o con:

```sql
INSERT INTO business (id, business_name, address, phone, city, state)
VALUES (1, 'Mi Negocio', 'Dirección', 'Teléfono', 'Ciudad', 'Departamento');
```

---

## Frontend (Vercel)

Cuatro cosas a configurar:

| Qué | Valor |
|---|---|
| Root Directory | `Dr.Stock-Client` |
| Output Directory | `dist/dr.stock-client/browser` — Angular 17 emite un nivel más adentro de lo habitual |
| Rewrite de rutas | Todo a `/index.html` |
| `CORS_ALLOWED_ORIGINS` (en el backend) | El dominio que asigne Vercel |

Dos detalles que no son obvios:

- **El rewrite no es opcional.** Es una SPA y el enrutado ocurre en el cliente:
  sin él, recargar una ruta interna como `/home-inventory` devuelve 404 porque
  ese archivo no existe en el servidor.

- **La URL de la API se compila dentro del bundle**, no se lee en tiempo de
  ejecución. Definirla como variable de entorno en Vercel **no funciona**: para
  cuando la app corre en el navegador el valor ya quedó incrustado. Hay que
  editar `src/environments/environment.prod.ts` antes de desplegar, cambiando el
  `/api` relativo actual por la URL absoluta del backend.

---

## Checklist

- [ ] Base de datos creada y accesible
- [ ] `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASSWORD` cargadas
- [ ] `JWT_SECRET` propio, generado una vez (32+ caracteres)
- [ ] `CORS_ALLOWED_ORIGINS` con el dominio real del frontend
- [ ] `SHOW_SQL=false`
- [ ] Usuario admin sembrado en la base
- [ ] `apiUrl` de `environment.prod.ts` apuntando al backend
- [ ] *Root Directory* de Vercel en `Dr.Stock-Client`
- [ ] Contraseña de `admin` cambiada tras el primer ingreso
