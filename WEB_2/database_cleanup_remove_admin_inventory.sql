-- Cleanup old admin import/export inventory module artifacts from PostgreSQL.
-- This does not remove product stock fields or checkout stock reservation logic.

DROP TABLE IF EXISTS inventory_transactions CASCADE;
