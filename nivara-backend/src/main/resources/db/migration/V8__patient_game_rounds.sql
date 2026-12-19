CREATE TABLE patient_game_rounds (
  uuid UUID PRIMARY KEY,
  patient_id BIGINT NOT NULL REFERENCES patients(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payload TEXT NOT NULL,
  hints INTEGER NOT NULL DEFAULT 0,
  submission TEXT
);
CREATE INDEX patient_game_round_expiry ON patient_game_rounds(started_at);
