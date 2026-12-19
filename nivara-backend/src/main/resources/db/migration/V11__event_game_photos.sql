CREATE OR REPLACE VIEW game_subjects AS
 SELECT patient_id, uuid, include_in_games FROM people WHERE deleted_at IS NULL
 UNION ALL SELECT patient_id, uuid, include_in_games FROM places WHERE deleted_at IS NULL
 UNION ALL SELECT patient_id, uuid, include_in_games FROM personal_objects WHERE deleted_at IS NULL
 UNION ALL SELECT patient_id, uuid, include_in_games FROM memories WHERE deleted_at IS NULL;
ALTER TABLE patient_game_rounds ADD COLUMN interactive BOOLEAN NOT NULL DEFAULT FALSE;
