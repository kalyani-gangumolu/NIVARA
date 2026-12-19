package com.sih.nivara.game.service;

import com.sih.nivara.entity.Patient;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.*;

@Repository
public class PlayRepository {
    private final JdbcTemplate db;
    public PlayRepository(JdbcTemplate db) { this.db=db; }

    Set<UUID> photos(Patient patient) {
        return new HashSet<>(db.queryForList("select subject_uuid from game_photos where patient_id=?",UUID.class,patient.getId()));
    }

    Map<UUID,Boolean> eligible(Patient patient) {
        Map<UUID,Boolean> result=new HashMap<>();
        db.query("""
            select s.uuid, g.subject_uuid is not null from game_subjects s
            left join game_photos g on g.subject_uuid=s.uuid and g.patient_id=s.patient_id
            where s.patient_id=? and s.include_in_games
            """,rs->{ result.put(rs.getObject(1,UUID.class),rs.getBoolean(2)); },patient.getId());
        return result;
    }

    Map<UUID,String> songs(Patient patient) {
        Map<UUID,String> songs = new HashMap<>();
        db.query("""
            select m.uuid,c.continuation from memory_song_clips c join memories m on m.id=c.memory_id
            where m.patient_id=? and m.deleted_at is null and m.include_in_games
            """,rs->{ songs.put(rs.getObject(1,UUID.class),rs.getString(2)); },patient.getId());
        return songs;
    }

    void song(long id,byte[] samples,String continuation) {
        if (samples==null) db.update("delete from memory_song_clips where memory_id=?",id);
        else db.update("""
            insert into memory_song_clips(memory_id,samples,continuation) values(?,?,?)
            on conflict(memory_id) do update set samples=excluded.samples,continuation=excluded.continuation
            """,id,samples,continuation);
    }

    byte[] audio(Patient patient,UUID event) {
        return db.query("""
            select c.samples from memory_song_clips c join memories m on m.id=c.memory_id
            where m.patient_id=? and m.uuid=? and m.deleted_at is null and m.include_in_games
            """,(rs,n)->rs.getBytes(1),patient.getId(),event).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    void create(Patient patient, UUID id, String payload) {
        db.update("delete from patient_game_rounds where started_at < now() - interval '24 hours'");
        db.update("insert into patient_game_rounds(patient_id,uuid,payload,interactive) values(?,?,?,true)",patient.getId(),id,payload);
    }

    String lock(Patient patient, UUID id) {
        return db.query("""
            select payload from patient_game_rounds where patient_id=? and uuid=? and interactive
              and started_at >= now() - interval '24 hours' for update
            """,(r,i)->r.getString(1),patient.getId(),id).stream().findFirst()
                .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    void update(Patient patient, UUID id, String payload,int hints,String submission) {
        db.update("update patient_game_rounds set payload=?,hints=?,submission=? where patient_id=? and uuid=? and interactive",
                payload,hints,submission,patient.getId(),id);
    }
}
