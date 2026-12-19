package com.sih.nivara.game.controller;

import com.sih.nivara.dto.request.GameResultCreateRequest;
import com.sih.nivara.entity.*;
import com.sih.nivara.entity.enums.GameResultStatus;
import com.sih.nivara.game.service.PatientDecks;
import com.sih.nivara.game.service.PatientDecks.Round;
import com.sih.nivara.repository.GameRecommendationRepository;
import com.sih.nivara.security.CurrentPatientProvider;
import com.sih.nivara.service.GameResultService;
import com.sih.nivara.service.GameService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/me/games")
@Transactional
public class PatientGameController {
    private final CurrentPatientProvider identity;
    private final PatientDecks decks;
    private final GameService games;
    private final GameResultService results;
    private final GameRecommendationRepository recommendations;
    private final JdbcTemplate db;
    private final JsonMapper json;

    public PatientGameController(CurrentPatientProvider identity, PatientDecks decks, GameService games,
                                 GameResultService results, GameRecommendationRepository recommendations,
                                 JdbcTemplate db, JsonMapper json) {
        this.identity = identity;
        this.decks = decks;
        this.games = games;
        this.results = results;
        this.recommendations = recommendations;
        this.db = db;
        this.json = json;
    }

    public record Available(String code, String name, boolean ready) {}
    public record Start(@NotBlank String code, @Min(1) @Max(5) short difficulty) {}
    public record Session(UUID id, List<PatientDecks.Question> questions) {}
    public record Submission(@NotBlank String code, @NotNull GameResultStatus status,
                             @NotNull @Size(max=6) List<@NotNull @Size(max=2000) String> answers) {}
    public record Score(UUID uuid, int score, int total) {}
    public record Suggestion(String code, short difficulty, String reason) {}
    private record Stored(Round round, Instant start, int hints, String submission) {}

    @GetMapping
    public List<Available> list() {
        var deck = decks.content(identity.requirePatient());
        return games.findActive().stream().map(g -> new Available(g.getCode(), g.getName(), decks.ready(g, deck))).toList();
    }

    @PostMapping("/recommendations")
    public Suggestion recommend() {
        var patient = identity.requirePatient();
        var deck = decks.content(patient);
        var available = games.findActive().stream().filter(g -> decks.ready(g, deck)).toList();
        var recent = results.findByPatient(patient).stream()
                .filter(r -> r.getStatus() == GameResultStatus.COMPLETED && r.getTotalQuestions() > 0)
                .filter(r -> available.stream().anyMatch(g -> g.getCode().equals(r.getGame().getCode())))
                .limit(5).toList();
        Game game = recent.isEmpty() ? available.stream().min(Comparator.comparing(g -> !g.getCode().equals("MEMORY_MATCH")))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)) : recent.getFirst().getGame();
        short level = game.getMinDifficulty();
        String reason = "Start with a short round using available activities.";
        if (!recent.isEmpty()) {
            var same = recent.stream().filter(r -> r.getGame().getCode().equals(game.getCode())).toList();
            double average = same.stream().mapToDouble(r -> (double) r.getCorrectAnswers() / r.getTotalQuestions()).average().orElseThrow();
            int change = average >= .8 ? 1 : average < .5 ? -1 : 0;
            level = (short) Math.clamp(same.getFirst().getDifficultyLevel() + change, game.getMinDifficulty(), game.getMaxDifficulty());
            reason = "You matched " + Math.round(100 * average) + "% on average in your last " + same.size()
                    + " completed round(s) of this game. Try level " + level + ".";
        }
        var suggestion = new GameRecommendation(patient, game, game.getCognitiveDomain(), level, "rules-v1");
        suggestion.setReason(reason);
        suggestion.setValidUntil(Instant.now().plus(Duration.ofDays(1)));
        recommendations.save(suggestion);
        return new Suggestion(game.getCode(), level, reason);
    }

    @PostMapping
    public Session start(@Valid @RequestBody Start request) {
        var patient = identity.requirePatient();
        var game = games.findByCode(request.code()).filter(Game::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var deck = decks.content(patient);
        if (!decks.ready(game, deck) || request.difficulty() < game.getMinDifficulty()
                || request.difficulty() > game.getMaxDifficulty()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        var round = decks.generate(game, request.difficulty(), deck.get(game.getCode()));
        UUID id = UUID.randomUUID();
        db.update("delete from patient_game_rounds where started_at < now() - interval '24 hours'");
        db.update("insert into patient_game_rounds(uuid,patient_id,payload) values(?,?,?)",
                id, patient.getId(), json.writeValueAsString(round));
        return new Session(id, round.questions());
    }

    private Stored load(UUID id, Patient patient) {
        return db.query("""
                select payload, started_at, hints, submission from patient_game_rounds
                where uuid = ? and patient_id = ? and not interactive and started_at >= now() - interval '24 hours' for update
                """, (rs, row) -> new Stored(json.readValue(rs.getString(1), Round.class),
                rs.getTimestamp(2).toInstant(), rs.getInt(3), rs.getString(4)), id, patient.getId())
                .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping("/{id}/hint")
    public Map<String,String> hint(@PathVariable UUID id, @RequestParam int index, @RequestParam int level) {
        var stored = load(id, identity.requirePatient());
        var answers = stored.round().answers();
        if (stored.submission() != null || index < 0 || index >= answers.size() || level < 1 || level > 3)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String word = answers.get(index);
        int length = word.codePointCount(0, word.length());
        int end = level == 1 ? 1 : level == 2 ? (length + 1) / 2 : length;
        db.update("update patient_game_rounds set hints = least(hints + 1, 32767) where uuid = ?", id);
        return Map.of("hint", word.substring(0, word.offsetByCodePoints(0, end)) + (end < length ? "…" : ""));
    }

    @PostMapping("/{id}/submit")
    public Score submit(@PathVariable UUID id, @Valid @RequestBody Submission request) {
        var patient = identity.requirePatient();
        var stored = load(id, patient);
        var round = stored.round();
        short total = (short) round.questions().size();
        short attempts = (short) request.answers().size();
        String payload = json.writeValueAsString(request);
        if (!round.code().equals(request.code()) || attempts > total
                || (request.status() == GameResultStatus.COMPLETED && attempts != total)
                || (stored.submission() != null && !stored.submission().equals(payload)))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        short correct = 0;
        for (int i = 0; i < attempts; i++) {
            String answer = request.answers().get(i);
            if (!round.questions().get(i).choices().contains(answer)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            if (answer.equals(round.answers().get(i))) correct++;
        }
        var now = Instant.now();
        var saved = results.record(patient, new GameResultCreateRequest(id, round.code(), round.difficulty(),
                request.status(), stored.start(), now, (int) Duration.between(stored.start(), now).toMillis(),
                (int) correct, (int) total, total, correct, (short) (attempts - correct), attempts,
                (short) stored.hints(), null, false, patient.getPreferredLanguage(), List.of())).result();
        if (stored.submission() == null) db.update("update patient_game_rounds set submission = ? where uuid = ?", payload, id);
        return new Score(saved.getUuid(), saved.getScore(), saved.getTotalQuestions());
    }
}
