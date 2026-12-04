CREATE TABLE IF NOT EXISTS notes (
  id         SERIAL PRIMARY KEY,
  body       TEXT NOT NULL CHECK (length(body) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);