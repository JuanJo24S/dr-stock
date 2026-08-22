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
| `JWT_SECRET` | `openssl rand -base64 64` | **Mínimo 64 caracteres** (ver abajo) |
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

### 2. El `JWT_SECRET` debe tener 64 caracteres o más

Se firma con HS512, que exige una clave de 512 bits. Con un secreto más corto la
aplicación **falla al arrancar** con un mensaje explícito. Generar uno con:

```bash
openssl rand -base64 64
```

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

## Frontend

La URL de la API **se compila dentro del bundle**, no se lee de una variable en
tiempo de ejecución. Antes de construir para producción hay que ajustar
`Dr.Stock-Client/src/environments/environment.prod.ts`:

```ts
export const environment = {
  production: true,
  apiUrl: 'https://mi-api.onrender.com/api',
};
```

El valor actual es `/api` (relativo), pensado para servir frontend y backend
detrás del mismo dominio con un reverse proxy. Si se publican por separado, hay
que poner la URL absoluta.

Build:

```bash
cd Dr.Stock-Client
npm ci
npx ng build --configuration production   # queda en dist/dr.stock-client/browser
```

Es una SPA estática: cualquier hosting de archivos estáticos sirve. **Requiere
un rewrite de todas las rutas a `index.html`**, o al recargar una ruta interna
como `/home-inventory` el servidor devolverá 404.

---

## Checklist

- [ ] Base de datos creada y accesible
- [ ] `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASSWORD` cargadas
- [ ] `JWT_SECRET` propio, de 64+ caracteres
- [ ] `CORS_ALLOWED_ORIGINS` con el dominio real del frontend
- [ ] `SHOW_SQL=false`
- [ ] Usuario admin sembrado en la base
- [ ] `apiUrl` de `environment.prod.ts` apuntando al backend
- [ ] Rewrite a `index.html` configurado en el hosting del frontend
- [ ] Contraseña de `admin` cambiada tras el primer ingreso
