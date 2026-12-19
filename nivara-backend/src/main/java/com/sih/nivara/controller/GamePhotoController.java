package com.sih.nivara.controller;

import com.sih.nivara.entity.enums.AccessLevel;
import com.sih.nivara.security.CurrentPatientProvider;
import com.sih.nivara.service.PatientAccessService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.*;
import java.util.*;

@RestController
public class GamePhotoController {
    private final PatientAccessService access;
    private final CurrentPatientProvider identity;
    private final JdbcTemplate db;

    public GamePhotoController(PatientAccessService access, CurrentPatientProvider identity, JdbcTemplate db) {
        this.access = access;
        this.identity = identity;
        this.db = db;
    }

    public record Photo(@NotBlank @Size(max=1400000) String jpeg) {}

    // Accept small JPEGs only. Inspect dimensions before decoding and strip all metadata.
    private static byte[] clean(String encoded) {
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(Base64.getDecoder().decode(encoded)))) {
            var reader = ImageIO.getImageReadersByFormatName("jpeg").next();
            try {
                reader.setInput(input, true, true);
                if (reader.getWidth(0) > 1024 || reader.getHeight(0) > 1024)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                var bytes = new ByteArrayOutputStream();
                ImageIO.write(reader.read(0), "jpeg", bytes);
                if (bytes.size() == 0 || bytes.size() > 1048576)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                return bytes.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
    }

    @PutMapping("/api/patients/{patient}/photos/{subject}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable UUID patient, @PathVariable UUID subject, @Valid @RequestBody Photo photo) {
        var owner = access.requirePatient(patient, AccessLevel.EDITOR);
        int changed = db.update("""
                insert into game_photos(patient_id,subject_uuid,jpeg)
                select patient_id,uuid,? from game_subjects where patient_id=? and uuid=?
                on conflict(patient_id,subject_uuid) do update set jpeg=excluded.jpeg
                """, clean(photo.jpeg()), owner.getId(), subject);
        if (changed == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @DeleteMapping("/api/patients/{patient}/photos/{subject}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID patient, @PathVariable UUID subject) {
        var owner = access.requirePatient(patient, AccessLevel.EDITOR);
        db.update("delete from game_photos where patient_id=? and subject_uuid=?", owner.getId(), subject);
    }

    @GetMapping("/api/patients/{patient}/photos")
    public List<UUID> list(@PathVariable UUID patient) {
        var owner = access.requirePatient(patient, AccessLevel.VIEWER);
        return db.queryForList("select subject_uuid from game_photos where patient_id=?", UUID.class, owner.getId());
    }

    @GetMapping("/api/patients/{patient}/photos/{subject}")
    public ResponseEntity<Photo> view(@PathVariable UUID patient, @PathVariable UUID subject) {
        return fetch(access.requirePatient(patient, AccessLevel.VIEWER).getId(), subject, false);
    }

    @GetMapping("/api/me/photos/{subject}")
    public ResponseEntity<Photo> ownPhoto(@PathVariable UUID subject) {
        return fetch(identity.requirePatient().getId(), subject, true);
    }

    private ResponseEntity<Photo> fetch(long patient, UUID subject, boolean inGame) {
        var photo = db.query("""
                select g.jpeg from game_photos g join game_subjects s
                on s.uuid=g.subject_uuid and s.patient_id=g.patient_id
                where g.patient_id=? and s.uuid=? and (s.include_in_games or not ?)
                """, (rs,n) -> new Photo(Base64.getEncoder().encodeToString(rs.getBytes(1))), patient, subject, inGame)
                .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(photo);
    }
}
