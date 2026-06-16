-- A template that generates transactions on a schedule.
-- next_run is the next date a transaction should be created for this rule.
CREATE TABLE recurring (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  type        TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  description TEXT,
  frequency   TEXT NOT NULL CHECK (frequency IN ('weekly', 'monthly')),
  next_run    DATE NOT NULL,
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
