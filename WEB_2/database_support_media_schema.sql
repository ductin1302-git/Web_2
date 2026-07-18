-- Support/complaint media schema check for PostgreSQL database Web2.
-- Hibernate ddl-auto=update can create these automatically; run this manually
-- when the existing database needs to be verified or repaired.

ALTER TABLE IF EXISTS support_tickets
  ALTER COLUMN message TYPE varchar(10000);

ALTER TABLE IF EXISTS support_messages
  ALTER COLUMN message TYPE varchar(10000);

CREATE TABLE IF NOT EXISTS support_messages (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL,
  sender_type varchar(255) DEFAULT 'CUSTOMER',
  sender_name varchar(255),
  message varchar(10000) NOT NULL,
  created_at timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  read_by_customer boolean NOT NULL DEFAULT false,
  read_by_admin boolean NOT NULL DEFAULT false,
  CONSTRAINT fk_support_messages_ticket
    FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_support_messages_ticket_created
  ON support_messages(ticket_id, created_at);

SELECT
  'support_tickets.message' AS checked_column,
  data_type,
  character_maximum_length
FROM information_schema.columns
WHERE table_name = 'support_tickets' AND column_name = 'message'
UNION ALL
SELECT
  'support_messages.message' AS checked_column,
  data_type,
  character_maximum_length
FROM information_schema.columns
WHERE table_name = 'support_messages' AND column_name = 'message';
