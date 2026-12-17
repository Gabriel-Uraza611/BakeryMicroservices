-- users_db: roles and users
-- Passwords are BCrypt hashes of the test credentials documented in AGENTS.md.

CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    role_id BIGINT NOT NULL,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
);

INSERT INTO roles (name) VALUES
    ('ADMIN'),
    ('CASHIER')
ON CONFLICT (name) DO NOTHING;

INSERT INTO users (name, username, password_hash, active, role_id)
SELECT seed.name, seed.username, seed.password_hash, TRUE, r.id
FROM (VALUES
    ('JesuCristo', 'JesuCristo', '$2a$10$NAKRwtg3itD6YLsfibF7duO6dudWBWgJqlFhLfebSV7Bdl1oDRGn.', 'ADMIN'),
    ('PedroElCasado', 'PedroElCasado', '$2a$10$iZ/o8RGSWnH1TtGeDaj2BugdZJsQdvHSeJwT7rLCi2w6yRw3vC2Iq', 'CASHIER'),
    ('JuanElAmado', 'JuanElAmado', '$2a$10$GQxR.WaU9w.Vb8I/aXlb5el/PSEY5BJl8jEqO496VBc4B347UFtxG', 'CASHIER'),
    ('PablitoElBasado', 'PablitoElBasado', '$2a$10$PKmMFjLzsfgMj8a1Kbhj8umFfHEUTnsbk5GWTrHGmauRXRHgb4lpa', 'ADMIN'),
    ('TomasitoElIncredulito', 'TomasitoElIncredulito', '$2a$10$MTz8PP2vyFaRVp8wH79a2.013/E80YQ6rxRN9V4oIE8pEuZ4lyvOu', 'CASHIER')
) AS seed(name, username, password_hash, role_name)
JOIN roles r ON r.name = seed.role_name
ON CONFLICT (username) DO NOTHING;
