-- Cleanup old system audit log module artifacts from PostgreSQL.

DROP TABLE IF EXISTS audit_logs CASCADE;
