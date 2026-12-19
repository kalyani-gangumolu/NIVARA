package com.sih.nivara.game.controller;

import com.sih.nivara.game.service.PlayLibrary;
import com.sih.nivara.security.CurrentPatientProvider;
import com.sih.nivara.service.PatientAccessService;
import com.sih.nivara.entity.enums.AccessLevel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
public class MemorySongController {
    private final CurrentPatientProvider identity;
    private final PatientAccessService access;
    private final PlayLibrary library;
    public MemorySongController(CurrentPatientProvider identity,PatientAccessService access,PlayLibrary library) {
        this.identity=identity;
        this.access=access;
        this.library=library;
    }
    public record Clip(@NotNull @Size(min=2,max=480000) byte[] samples,
                       @NotBlank @Size(max=160) String continuation) {}
    public record Audio(byte[] samples) {}

    @GetMapping("/api/me/songs")
    public ResponseEntity<java.util.List<PlayLibrary.Entry>> recordings() {
        var album = library.load(identity.requirePatient());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(album.entries().stream()
                .filter(entry -> album.songs().containsKey(entry.id())).toList());
    }

    @PutMapping("/api/patients/{patient}/songs/{event}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void put(@PathVariable UUID patient,@PathVariable UUID event,@Valid @RequestBody Clip clip) {
        library.song(access.requirePatient(patient,AccessLevel.EDITOR),event,clip.samples(),clip.continuation());
    }

    @DeleteMapping("/api/patients/{patient}/songs/{event}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID patient,@PathVariable UUID event) {
        library.song(access.requirePatient(patient,AccessLevel.EDITOR),event,null,null);
    }

    @GetMapping("/api/me/songs/{event}")
    public ResponseEntity<Audio> listen(@PathVariable UUID event) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Audio(library.audio(identity.requirePatient(),event)));
    }
}
