CREATE VIEW game_subjects AS
 SELECT patient_id, uuid, include_in_games FROM people WHERE deleted_at IS NULL
 UNION ALL SELECT patient_id, uuid, include_in_games FROM places WHERE deleted_at IS NULL
 UNION ALL SELECT patient_id, uuid, include_in_games FROM personal_objects WHERE deleted_at IS NULL;

CREATE TABLE game_photos (
    patient_id BIGINT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    subject_uuid UUID NOT NULL,
    jpeg BYTEA NOT NULL CHECK (octet_length(jpeg) BETWEEN 1 AND 1048576),
    PRIMARY KEY (patient_id, subject_uuid)
);
