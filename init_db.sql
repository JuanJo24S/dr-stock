-- Este script se ejecuta automáticamente al crear el contenedor de Postgres
-- (docker-entrypoint-initdb.d). La base de datos ya la crea POSTGRES_DB.

-- Crear tabla Business
CREATE TABLE business (
    id INT PRIMARY KEY DEFAULT 1,
    business_name VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL
);

-- Crear tabla Product
CREATE TABLE product (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NOT NULL,
    price INT NOT NULL,
    stock_amount INT NOT NULL,
    category VARCHAR(100) NOT NULL,
    provider VARCHAR(100) NOT NULL
);

-- Crear tabla Client
CREATE TABLE client (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100) NOT NULL
);

-- Crear tabla Account
CREATE TABLE account (
    id SERIAL PRIMARY KEY,
    user_name VARCHAR(50) NOT NULL,
    role VARCHAR(10) NOT NULL CHECK (role IN ('User', 'Admin')),
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

-- Crear tabla Invoice
CREATE TABLE invoice (
    id BIGSERIAL PRIMARY KEY,
    product_name VARCHAR(100) NOT NULL,
    cant INT NOT NULL,
    price INT NOT NULL,
    total INT NOT NULL,
    invoice_date TIMESTAMP NOT NULL
);

-- Insertar datos en la tabla Business (solo un registro)
INSERT INTO business (business_name, address, phone, city, state)
VALUES
('Dr. Stock', 'Por favor llena este campo', 'Por favor llena este campo', 'Por favor llena este campo', 'Por favor llena este campo');

-- Insertar datos en la tabla Product (20 registros con precios variados)
INSERT INTO product (name, description, price, stock_amount, category, provider)
VALUES
('Laptop HP', 'Laptop HP modelo 14', 1000, 45, 'Electrónica', 'HP'),
('Smartphone Samsung Galaxy', 'Samsung Galaxy S22', 100000, 75, 'Electrónica', 'Samsung'),
('Refrigerador Whirlpool', 'Refrigerador de 300L', 500000, 50, 'Electrónica', 'Whirlpool'),
('Microondas LG', 'Microondas LG 30L', 1000, 60, 'Electrónica', 'LG'),
('Lavadora Samsung', 'Lavadora Samsung de 12kg', 100000, 55, 'Electrónica', 'Samsung'),
('Aire Acondicionado LG', 'Aire acondicionado de 2 toneladas', 500000, 40, 'Electrónica', 'LG'),
('Televisor Inteligente Sony', 'TV Sony 55" 4K', 1000000, 65, 'Electrónica', 'Sony'),
('Licuadora Philips', 'Licuadora Philips 1.5L', 1000, 80, 'Electrónica', 'Philips'),
('Cafetera Nespresso', 'Cafetera Nespresso modelo X100', 1000, 72, 'Electrónica', 'Nespresso'),
('Refrigerador LG', 'Refrigerador LG de 250L', 100000, 55, 'Electrónica', 'LG'),
('iPhone', 'iPhone 13 Pro Max 256GB', 100000, 60, 'Electrónica', 'Apple'),
('Tableta Samsung Galaxy', 'Tableta Samsung Tab A7', 1000, 50, 'Electrónica', 'Samsung'),
('Laptop Dell', 'Laptop Dell XPS 13', 100000, 48, 'Electrónica', 'Dell'),
('Bocina Bluetooth Bose', 'Bocina Bluetooth Bose SoundLink', 1000, 77, 'Electrónica', 'Bose'),
('Cámara Digital Canon', 'Cámara Canon EOS M50', 100000, 64, 'Electrónica', 'Canon'),
('Reloj Inteligente Garmin', 'Reloj Garmin Fenix 6', 100000, 59, 'Electrónica', 'Garmin'),
('Laptop Lenovo', 'Laptop Lenovo ThinkPad', 100000, 53, 'Electrónica', 'Lenovo'),
('Ventilador Eléctrico Dyson', 'Ventilador eléctrico Dyson 360', 1000, 80, 'Electrónica', 'Dyson'),
('Molino de Café Breville', 'Molino de café Breville', 1000, 62, 'Electrónica', 'Breville'),
('Smartphone Xiaomi', 'Xiaomi Mi 11', 100000, 50, 'Electrónica', 'Xiaomi');

-- Insertar datos en la tabla Client (10 registros)
INSERT INTO client (full_name, phone, email)
VALUES
('Juan Pérez', '555123456', 'juanperez@example.com'),
('María López', '555234567', 'marialopez@example.com'),
('Carlos Martínez', '555345678', 'carlosm@example.com'),
('Ana Gómez', '555456789', 'anagomez@example.com'),
('Luis Rodríguez', '555567890', 'luisr@example.com'),
('Laura Fernández', '555678901', 'lauraf@example.com'),
('Pedro Sánchez', '555789012', 'pedrosanchez@example.com'),
('Sofía Ruiz', '555890123', 'sofiaruiz@example.com'),
('Jorge Díaz', '555901234', 'jorgediaz@example.com'),
('Carmen Herrera', '555012345', 'carmenh@example.com');

-- Insertar datos en la tabla Account (usuarios con roles "Admin" y "User")
-- Cuenta admin "quemada": userName=admin / password=admin123 (cambiar en un entorno real)
INSERT INTO account (user_name, role, password, created_at)
VALUES
('admin', 'Admin', '$2a$10$imhVcbVnfLsqvUePS5Wrx.8/DP4WdBcV4iLSFdu8tQN4vv4zIRHx2', NOW()),
('juan_perez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('maria_lopez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('carlos_martinez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('ana_gomez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('luis_rodriguez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('laura_fernandez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('pedro_sanchez', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('sofia_ruiz', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW()),
('jorge_diaz', 'User', '$2a$10$PVh/cm5.NSIEgSEmuqAA9.sgf28g5dOLY5DcZLbI5B1PrWXv.9nIa', NOW());

-- Insertar datos en la tabla Invoice (10 registros de ejemplo)
INSERT INTO invoice (product_name, cant, price, total, invoice_date)
VALUES
('Laptop HP', 1, 1000, 1000, NOW()),
('Smartphone Samsung Galaxy', 2, 100000, 200000, NOW()),
('Refrigerador Whirlpool', 1, 500000, 500000, NOW()),
('Microondas LG', 3, 1000, 3000, NOW()),
('Lavadora Samsung', 1, 100000, 100000, NOW()),
('Aire Acondicionado LG', 2, 500000, 1000000, NOW()),
('Televisor Inteligente Sony', 1, 1000000, 1000000, NOW()),
('Licuadora Philips', 5, 1000, 5000, NOW()),
('Cafetera Nespresso', 2, 1000, 2000, NOW()),
('Refrigerador LG', 1, 100000, 100000, NOW());
