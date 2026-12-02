-- Migration number: 0001  feedback table
CREATE TABLE feedback (
  id          TEXT PRIMARY KEY,
  app         TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('bug', 'idea', 'praise', 'other')),
  message     TEXT NOT NULL,
  email       TEXT,
  app_version TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_feedback_app_created ON feedback (app, created_at DESC, id DESC);
CREATE INDEX idx_feedback_created ON feedback (created_at);
