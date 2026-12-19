package com.sih.nivara.game.controller;

import com.sih.nivara.game.service.PlaySessionService;
import com.sih.nivara.game.service.PlayLibrary.Entry;
import com.sih.nivara.game.service.PlayGenerator.GameInfo;
import com.sih.nivara.game.service.PlaySessionService.*;
import com.sih.nivara.security.CurrentPatientProvider;
import com.sih.nivara.service.PatientAccessService;
import com.sih.nivara.entity.enums.AccessLevel;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
public class PlayController {
    private final CurrentPatientProvider identity;
    private final PatientAccessService access;
    private final PlaySessionService play;

    public PlayController(CurrentPatientProvider identity,PatientAccessService access,PlaySessionService play) {
        this.identity=identity;
        this.access=access;
        this.play=play;
    }

    @GetMapping("/api/me/games/gallery")
    public List<Entry> gallery() { return play.gallery(identity.requirePatient()); }

    @GetMapping("/api/me/games/library")
    public List<GameInfo> library() { return play.catalog(identity.requirePatient()); }

    @GetMapping("/api/patients/{patient}/games/library")
    public List<GameInfo> readiness(@PathVariable UUID patient) {
        return play.catalog(access.requirePatient(patient,AccessLevel.VIEWER));
    }

    @PostMapping("/api/me/games/library/recommendations")
    public Pick recommend() { return play.recommend(identity.requirePatient()); }

    @PostMapping("/api/me/games/sessions")
    public View start(@Valid @RequestBody PatientGameController.Start request) {
        return play.start(identity.requirePatient(),request.code(),request.difficulty());
    }

    @PostMapping("/api/me/games/sessions/{id}")
    public View act(@PathVariable UUID id,@RequestBody Action action) {
        return play.act(identity.requirePatient(),id,action);
    }
}
