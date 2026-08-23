-- Datos base para que cualquier entorno nuevo arranque utilizable.
--
-- Antes esto vivía en init_db.sql, que solo ejecutaba el contenedor local en su
-- primer arranque: al desplegar, la base quedaba vacía y sin cuenta con la que
-- iniciar sesión. Como migración se aplica en todos los entornos.
--
-- Cada bloque comprueba antes de insertar, así que correrlo sobre una base que
-- ya tenía datos no duplica nada.

-- Cuenta de administrador inicial: admin / admin123
-- La contraseña debe cambiarse desde el panel tras el primer ingreso.
INSERT INTO account (user_name, role, password, created_at)
SELECT 'admin', 'Admin', '$2a$10$imhVcbVnfLsqvUePS5Wrx.8/DP4WdBcV4iLSFdu8tQN4vv4zIRHx2', NOW()
WHERE NOT EXISTS (SELECT 1 FROM account WHERE user_name = 'admin');

-- Datos del negocio. Son de ejemplo a propósito: se editan desde
-- Administración -> Empresa y encabezan cada recibo emitido.
INSERT INTO business (id, business_name, address, phone, city, state)
SELECT 1, 'Mi Negocio', 'Calle 123 # 45-67', '300 000 0000', 'Neiva', 'Huila'
WHERE NOT EXISTS (SELECT 1 FROM business WHERE id = 1);

-- Catálogo de ejemplo. Incluye a propósito productos agotados y con stock bajo
-- para que los estados y las alertas se vean apenas se entra.
INSERT INTO product (name, description, price, stock_amount, category, provider)
SELECT * FROM (VALUES
    ('Laptop HP 14',            'Laptop HP modelo 14, 8GB RAM',      2400000, 12, 'Computo',     'HP'),
    ('Laptop Dell XPS 13',      'Dell XPS 13, 16GB RAM',             4800000,  6, 'Computo',     'Dell'),
    ('Monitor LG 24"',          'Monitor LG 24 pulgadas Full HD',     650000, 25, 'Computo',     'LG'),
    ('Teclado mecanico Redragon','Teclado mecanico retroiluminado',    180000, 40, 'Accesorios',  'Redragon'),
    ('Mouse Logitech M170',     'Mouse inalambrico',                    60000,  0, 'Accesorios',  'Logitech'),
    ('Audifonos Sony WH-1000',  'Audifonos con cancelacion de ruido', 1200000,  3, 'Audio',       'Sony'),
    ('Parlante JBL Flip 6',     'Parlante bluetooth portatil',         520000, 18, 'Audio',       'JBL'),
    ('Smartphone Xiaomi Mi 11', 'Xiaomi Mi 11, 128GB',               1800000,  0, 'Telefonia',   'Xiaomi'),
    ('Tablet Samsung Tab A7',   'Samsung Galaxy Tab A7 10"',          900000, 15, 'Telefonia',   'Samsung'),
    ('Impresora Epson L3250',   'Impresora multifuncional',           850000,  8, 'Oficina',     'Epson')
) AS nuevos(name, description, price, stock_amount, category, provider)
WHERE NOT EXISTS (SELECT 1 FROM product);
