-- Cleanup old brand module artifacts from PostgreSQL.
-- Run against database Web2 after deploying the source changes.

ALTER TABLE IF EXISTS products DROP COLUMN IF EXISTS brand_id;
DROP TABLE IF EXISTS brands CASCADE;
