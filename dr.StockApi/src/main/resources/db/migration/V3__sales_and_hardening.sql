-- Ventas registradas en el servidor y endurecimiento del esquema.
--
-- V1 y V2 ya se aplicaron en producción y no se tocan. Esta migración:
--   1. Limpia datos heredados que el esquema anterior permitía (nulos, negativos,
--      roles escritos de varias formas, usuarios repetidos) para poder exigir
--      NOT NULL, CHECK y UNIQUE sin que falle sobre una base real.
--   2. Agrega lo que necesitan la revocación de sesiones y el cambio de
--      contraseña obligatorio.
--   3. Crea las tablas de ventas. Hasta ahora el navegador descontaba el stock y
--      guardaba una "factura" por producto; desde aquí el servidor registra la
--      venta completa y descuenta el stock en la misma transacción.
--
-- Las tablas heredadas client e invoice se conservan intactas como histórico:
-- sus filas se copian a sale/sale_line y una migración futura podrá retirarlas.

-- ---------------------------------------------------------------------------
-- Cuentas
-- ---------------------------------------------------------------------------

-- Cuentas sin nombre: imposibles de usar, pero no se borran datos.
UPDATE account SET user_name = 'usuario-' || id WHERE user_name IS NULL OR btrim(user_name) = '';

-- Nombres repetidos (sin distinguir mayúsculas): se conserva el más antiguo y a los
-- demás se les agrega su id, para poder exigir unicidad.
UPDATE account a
SET user_name = a.user_name || '-' || a.id
WHERE EXISTS (
    SELECT 1 FROM account b
    WHERE lower(b.user_name) = lower(a.user_name) AND b.id < a.id
);

-- El rol se guardaba como texto libre ('Admin', 'admin', 'User'...). Ahora solo hay dos.
UPDATE account SET role = CASE WHEN lower(btrim(role)) = 'admin' THEN 'ADMIN' ELSE 'USER' END;

UPDATE account SET password = '' WHERE password IS NULL;

-- Las fechas se guardaban sin zona horaria con la hora del servidor, que en el
-- despliegue es UTC.
ALTER TABLE account ALTER COLUMN created_at TYPE timestamptz USING created_at AT TIME ZONE 'UTC';
UPDATE account SET created_at = now() WHERE created_at IS NULL;

-- Cada cambio de contraseña o de rol sube la versión e invalida los tokens anteriores.
ALTER TABLE account ADD COLUMN token_version integer NOT NULL DEFAULT 0;

-- Una cuenta con contraseña conocida por otra persona (la inicial del seed, o una
-- asignada por un administrador) debe cambiarla antes de usar la aplicación.
ALTER TABLE account ADD COLUMN must_change_password boolean NOT NULL DEFAULT false;
UPDATE account
SET must_change_password = true
WHERE password = '$2a$10$imhVcbVnfLsqvUePS5Wrx.8/DP4WdBcV4iLSFdu8tQN4vv4zIRHx2';

ALTER TABLE account
    ALTER COLUMN user_name SET NOT NULL,
    ALTER COLUMN role SET NOT NULL,
    ALTER COLUMN password SET NOT NULL,
    ALTER COLUMN created_at SET NOT NULL,
    ADD CONSTRAINT account_role_check CHECK (role IN ('ADMIN', 'USER'));

CREATE UNIQUE INDEX account_user_name_lower_key ON account (lower(user_name));

-- ---------------------------------------------------------------------------
-- Productos
-- ---------------------------------------------------------------------------

UPDATE product SET name = 'Producto ' || id WHERE name IS NULL OR btrim(name) = '';
UPDATE product SET price = 0 WHERE price IS NULL OR price < 0;
UPDATE product SET stock_amount = 0 WHERE stock_amount IS NULL OR stock_amount < 0;

-- Stock mínimo por producto. Antes era un umbral fijo de 40 unidades en el
-- frontend; se conserva como valor inicial para no cambiar las alertas existentes.
ALTER TABLE product ADD COLUMN min_stock integer NOT NULL DEFAULT 40;

ALTER TABLE product
    ALTER COLUMN name SET NOT NULL,
    ALTER COLUMN price SET NOT NULL,
    ALTER COLUMN stock_amount SET NOT NULL,
    ADD CONSTRAINT product_price_check CHECK (price >= 0),
    -- Última barrera contra la sobreventa: aunque fallara el bloqueo, la base no
    -- acepta stock negativo.
    ADD CONSTRAINT product_stock_check CHECK (stock_amount >= 0),
    ADD CONSTRAINT product_min_stock_check CHECK (min_stock >= 0);

-- ---------------------------------------------------------------------------
-- Negocio
-- ---------------------------------------------------------------------------

UPDATE business SET
    business_name = COALESCE(NULLIF(btrim(business_name), ''), 'Mi Negocio'),
    address       = COALESCE(NULLIF(btrim(address), ''), 'Por definir'),
    phone         = COALESCE(NULLIF(btrim(phone), ''), 'Por definir'),
    city          = COALESCE(NULLIF(btrim(city), ''), 'Por definir'),
    state         = COALESCE(NULLIF(btrim(state), ''), 'Por definir');

ALTER TABLE business
    ALTER COLUMN business_name SET NOT NULL,
    ALTER COLUMN address SET NOT NULL,
    ALTER COLUMN phone SET NOT NULL,
    ALTER COLUMN city SET NOT NULL,
    ALTER COLUMN state SET NOT NULL,
    ADD CONSTRAINT business_singleton_check CHECK (id = 1);

-- ---------------------------------------------------------------------------
-- Ventas
-- ---------------------------------------------------------------------------

CREATE TABLE sale (
    id              bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    created_at      timestamptz  NOT NULL,
    -- La venta sobrevive a la cuenta que la hizo: se guarda también el nombre.
    seller_id       integer      REFERENCES account (id) ON DELETE SET NULL,
    seller_username varchar(255) NOT NULL,
    -- Datos del cliente: opcionales y solo los necesarios para el recibo
    -- (Ley 1581 de 2012, principio de finalidad).
    customer_name   varchar(120),
    customer_phone  varchar(30),
    customer_email  varchar(254),
    customer_city   varchar(80),
    total           bigint       NOT NULL CHECK (total >= 0),
    -- Evita registrar dos veces la misma venta si el cliente reintenta.
    idempotency_key varchar(100) UNIQUE
);

CREATE INDEX sale_created_at_idx ON sale (created_at DESC);

CREATE TABLE sale_line (
    id           bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    sale_id      bigint       NOT NULL REFERENCES sale (id) ON DELETE CASCADE,
    line_number  integer      NOT NULL,
    -- El producto puede borrarse después; la línea conserva nombre y precio cobrados.
    product_id   integer      REFERENCES product (id) ON DELETE SET NULL,
    product_name varchar(255) NOT NULL,
    unit_price   integer      NOT NULL CHECK (unit_price >= 0),
    quantity     integer      NOT NULL CHECK (quantity > 0),
    subtotal     bigint       NOT NULL CHECK (subtotal >= 0),
    CONSTRAINT sale_line_number_key UNIQUE (sale_id, line_number)
);

CREATE INDEX sale_line_product_idx ON sale_line (product_id);

-- Histórico: cada factura heredada era un producto vendido; pasa a ser una venta
-- de una línea, para que aparezca en el historial nuevo.
WITH legacy AS (
    SELECT id, product_name, COALESCE(cant, 1) AS quantity, COALESCE(price, 0) AS unit_price,
           COALESCE(total, COALESCE(price, 0) * COALESCE(cant, 1)) AS total,
           COALESCE(invoice_date AT TIME ZONE 'UTC', now()) AS created_at
    FROM invoice
    WHERE COALESCE(cant, 1) > 0
), inserted AS (
    INSERT INTO sale (created_at, seller_username, total, idempotency_key)
    SELECT created_at, 'histórico', GREATEST(total, 0), 'legacy-invoice-' || id
    FROM legacy
    ORDER BY id
    RETURNING id, idempotency_key
)
INSERT INTO sale_line (sale_id, line_number, product_id, product_name, unit_price, quantity, subtotal)
SELECT i.id, 1, NULL, COALESCE(NULLIF(btrim(l.product_name), ''), 'Producto'),
       GREATEST(l.unit_price, 0), l.quantity, GREATEST(l.total, 0)
FROM inserted i
JOIN legacy l ON i.idempotency_key = 'legacy-invoice-' || l.id;
