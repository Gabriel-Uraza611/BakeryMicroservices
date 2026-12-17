CREATE TABLE IF NOT EXISTS workdays (
    id BIGSERIAL PRIMARY KEY,
    date DATE NOT NULL UNIQUE,
    opened_at TIMESTAMP NOT NULL,
    closed_at TIMESTAMP,
    closed_by BIGINT,
    state VARCHAR(10) NOT NULL,
    CONSTRAINT chk_workdays_state CHECK (state IN ('OPEN', 'CLOSED')),
    CONSTRAINT chk_workdays_state_dates CHECK (
        (state = 'OPEN' AND closed_at IS NULL AND closed_by IS NULL)
        OR (state = 'CLOSED' AND closed_at IS NOT NULL AND closed_by IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_workdays_single_open
    ON workdays ((state))
    WHERE state = 'OPEN';

CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,
    workday_id BIGINT NOT NULL REFERENCES workdays (id),
    cashier_id BIGINT NOT NULL,
    order_type VARCHAR(10) NOT NULL,
    table_number INTEGER,
    customer_label VARCHAR(50),
    state VARCHAR(10) NOT NULL,
    delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL,
    paid_at TIMESTAMP,
    cancelled_at TIMESTAMP,
    CONSTRAINT chk_orders_type CHECK (order_type IN ('DINE_IN', 'TAKEAWAY', 'DELIVERY')),
    CONSTRAINT chk_orders_state CHECK (state IN ('OPEN', 'PAID', 'CANCELLED')),
    CONSTRAINT chk_orders_table CHECK (
        (order_type = 'DINE_IN' AND table_number IS NOT NULL AND customer_label IS NULL)
        OR (
            order_type IN ('TAKEAWAY', 'DELIVERY')
            AND table_number IS NULL
            AND customer_label = 'Particular'
        )
    ),
    CONSTRAINT chk_orders_delivery_fee CHECK (
        (order_type = 'DELIVERY' AND delivery_fee > 0)
        OR (order_type <> 'DELIVERY' AND delivery_fee = 0)
    ),
    CONSTRAINT chk_orders_total CHECK (total >= 0),
    CONSTRAINT chk_orders_state_dates CHECK (
        (state = 'OPEN' AND paid_at IS NULL AND cancelled_at IS NULL)
        OR (state = 'PAID' AND paid_at IS NOT NULL AND cancelled_at IS NULL)
        OR (state = 'CANCELLED' AND cancelled_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_open_dine_in_table
    ON orders (table_number)
    WHERE state = 'OPEN' AND order_type = 'DINE_IN';

CREATE INDEX IF NOT EXISTS idx_orders_workday_state
    ON orders (workday_id, state);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
    ON orders (created_at);

CREATE TABLE IF NOT EXISTS order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    type_name VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    subtotal NUMERIC(12, 2) NOT NULL,
    CONSTRAINT uq_order_items_order_product UNIQUE (order_id, product_id),
    CONSTRAINT chk_order_items_quantity CHECK (quantity > 0),
    CONSTRAINT chk_order_items_unit_price CHECK (unit_price >= 0),
    CONSTRAINT chk_order_items_subtotal CHECK (subtotal > 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order
    ON order_items (order_id);

CREATE TABLE IF NOT EXISTS leftovers (
    id BIGSERIAL PRIMARY KEY,
    workday_id BIGINT NOT NULL REFERENCES workdays (id),
    product_id BIGINT NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL,
    note VARCHAR(255),
    CONSTRAINT uq_leftovers_workday_product UNIQUE (workday_id, product_id),
    CONSTRAINT chk_leftovers_quantity CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_leftovers_workday
    ON leftovers (workday_id);
