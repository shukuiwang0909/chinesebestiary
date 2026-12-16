-- Additive schema for the shipsite_events table.
-- Table and non-unique indexes only: no triggers, no retention or cleanup,
-- no backfill and no destructive statements.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name ON shipsite_events (name);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_sid ON shipsite_events (sid);
