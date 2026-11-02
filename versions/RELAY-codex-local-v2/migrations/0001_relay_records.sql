CREATE TABLE IF NOT EXISTS relay_records (
 namespace TEXT NOT NULL,
 key TEXT NOT NULL,
 value TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY (namespace, key)
);
