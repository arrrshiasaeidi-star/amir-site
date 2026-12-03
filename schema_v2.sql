-- Safe additive migration for the existing amir-db database.
-- Product columns are added conditionally by migrate-amir-db.yml.
-- Existing products and the admin password are preserved.
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY,
 customer_name TEXT NOT NULL,
 phone TEXT NOT NULL,
 province TEXT NOT NULL,
 city TEXT NOT NULL,
 address TEXT NOT NULL,
 postal_code TEXT DEFAULT '',
 items TEXT NOT NULL,
 total INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'awaiting_payment',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings (
 key TEXT PRIMARY KEY,
 value TEXT NOT NULL DEFAULT ''
);
