CREATE INDEX IF NOT EXISTS uploads_access_id
    ON uploads (access_id);

CREATE INDEX IF NOT EXISTS uploads_user_created
    ON uploads (user_id, created_at);

CREATE INDEX IF NOT EXISTS uploads_ip_created
    ON uploads (ip_address, created_at);

CREATE INDEX IF NOT EXISTS users_stripe_customer
    ON users (stripe_customer_id);
