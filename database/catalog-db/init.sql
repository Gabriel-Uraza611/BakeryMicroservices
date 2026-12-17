-- catalog_db: product types and products
-- Seed data follows the prices documented in AGENTS.md.

CREATE TABLE IF NOT EXISTS product_types (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    price NUMERIC(12, 2) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    type_id BIGINT NOT NULL,
    CONSTRAINT fk_products_type FOREIGN KEY (type_id) REFERENCES product_types (id),
    CONSTRAINT chk_products_price CHECK (price > 0)
);

CREATE INDEX IF NOT EXISTS idx_products_type_id ON products (type_id);

INSERT INTO product_types (name) VALUES
    ('parva'),
    ('desayunos'),
    ('jugos'),
    ('limonadas'),
    ('otras bebidas'),
    ('pan')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (name, price, active, type_id)
SELECT seed.name, seed.price, TRUE, pt.id
FROM (VALUES
    ('pandebono', 2500.00, 'parva'),
    ('churro', 2500.00, 'parva'),
    ('almohabana', 2500.00, 'parva'),
    ('buñuelo', 2000.00, 'parva'),
    ('empanada', 3000.00, 'parva'),
    ('rosca', 3500.00, 'parva'),
    ('croissant', 3500.00, 'parva'),
    ('dedo de queso', 3000.00, 'parva'),
    ('arepa con queso', 3500.00, 'parva'),
    ('pan de yuca', 2500.00, 'parva'),
    ('omelet', 10000.00, 'desayunos'),
    ('perico', 9000.00, 'desayunos'),
    ('huevos rancheros', 11000.00, 'desayunos'),
    ('lulo', 5000.00, 'jugos'),
    ('maracuya', 5000.00, 'jugos'),
    ('piña', 5000.00, 'jugos'),
    ('mango', 5000.00, 'jugos'),
    ('fresa', 5500.00, 'jugos'),
    ('mora', 5000.00, 'jugos'),
    ('normal', 4000.00, 'limonadas'),
    ('de coco', 6000.00, 'limonadas'),
    ('con aguapanela', 6000.00, 'limonadas'),
    ('cerveza', 5000.00, 'otras bebidas'),
    ('milo', 4500.00, 'otras bebidas'),
    ('cafe', 4000.00, 'otras bebidas'),
    ('chocolate', 4500.00, 'otras bebidas'),
    ('baguette', 5000.00, 'pan'),
    ('campesino', 5000.00, 'pan'),
    ('aliñado', 5000.00, 'pan'),
    ('queso', 5500.00, 'pan'),
    ('blandito', 4000.00, 'pan'),
    ('integral', 5000.00, 'pan'),
    ('de la abuela', 6000.00, 'pan'),
    ('chocha', 5000.00, 'pan')
) AS seed(name, price, type_name)
JOIN product_types pt ON pt.name = seed.type_name
ON CONFLICT (name) DO NOTHING;
