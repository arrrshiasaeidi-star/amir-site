-- Run once against the existing amir-db D1 database.
-- This is an additive migration; it preserves existing product rows and the admin password.
ALTER TABLE products ADD COLUMN images TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN variants TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN active INTEGER NOT NULL DEFAULT 1;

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
