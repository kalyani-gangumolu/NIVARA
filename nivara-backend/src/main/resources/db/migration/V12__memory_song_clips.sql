-- Short, mono, signed 16-bit little-endian PCM at 16 kHz. No audio in game results.
CREATE TABLE memory_song_clips (
    memory_id bigint PRIMARY KEY REFERENCES memories(id) ON DELETE CASCADE,
    samples bytea NOT NULL CHECK (octet_length(samples) BETWEEN 2 AND 480000 AND octet_length(samples)%2=0),
    continuation varchar(160) NOT NULL CHECK (length(trim(continuation))>0)
);
