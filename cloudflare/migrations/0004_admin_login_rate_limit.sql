-- Separate credentials are kept in Cloudflare secrets, NOT in this database.
-- This table only guards against online password guessing.
CREATE TABLE IF NOT EXISTS admin_login_rate_limit (
 key TEXT PRIMARY KEY,
 attempts INTEGER NOT NULL DEFAULT 0,
 reset_at INTEGER NOT NULL,
 locked_until INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_admin_login_rate_reset ON admin_login_rate_limit(reset_at);
