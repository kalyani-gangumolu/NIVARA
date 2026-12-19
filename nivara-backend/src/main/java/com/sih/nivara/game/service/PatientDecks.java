package com.sih.nivara.game.service;

import com.sih.nivara.entity.*;
import com.sih.nivara.service.*;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Stream;

@Service
public class PatientDecks {
    private final org.springframework.jdbc.core.JdbcTemplate db;
    private final PersonService people;
    private final PlaceService places;
    private final PersonalObjectService objects;
    private final MemoryService memories;

    public PatientDecks(PersonService people, PlaceService places, PersonalObjectService objects, MemoryService memories,
                        org.springframework.jdbc.core.JdbcTemplate db) {
        this.db = db;
        this.people = people;
        this.places = places;
        this.objects = objects;
        this.memories = memories;
    }

    public record Card(String prompt, String answer, UUID photo) {
        public Card(String prompt, String answer) { this(prompt, answer, null); }
    }
    public record Question(String prompt, List<String> choices, UUID photo) {}
    public record Round(String code, short difficulty, List<Question> questions, List<String> answers) {}

    private static String relationship(Person person) {
        return Objects.requireNonNullElse(person.getRelationshipLabel(), person.getRelationship().name())
                .replace('_', ' ').toLowerCase(Locale.ROOT);
    }

    private static String clue(String text, String fallback) {
        return text == null || text.isBlank() ? fallback : text;
    }

    private static String mask(String word) {
        return word.substring(0, word.offsetByCodePoints(0, 1)) + " … (" + word.codePointCount(0,word.length()) + " letters)";
    }

    public Map<String,List<Card>> content(Patient patient) {
        var photos = new HashSet<>(db.queryForList("select subject_uuid from game_photos where patient_id=?",
                UUID.class, patient.getId()));
        var persons = people.findByPatient(patient).stream()
                .filter(p -> p.isIncludeInGames() && p.getDeletedAt() == null).toList();
        var items = objects.findByPatient(patient).stream()
                .filter(o -> o.isIncludeInGames() && o.getDeletedAt() == null).toList();
        var events = memories.findByPatient(patient).stream()
                .filter(m -> m.isIncludeInGames() && m.getDeletedAt() == null).toList();
        var locations = places.findByPatient(patient).stream()
                .filter(p -> p.isIncludeInGames() && p.getDeletedAt() == null)
                .map(p -> new Card(clue(p.getDescription(), p.getPlaceType().name() + " · " + mask(p.getName())), p.getName(), photos.contains(p.getUuid()) ? p.getUuid() : null)).toList();
        var names = persons.stream().map(p -> new Card("Your " + relationship(p) + " · "
                + clue(p.getCalledAs(), clue(p.getDescription(), mask(p.getFullName()))), p.getFullName(), photos.contains(p.getUuid()) ? p.getUuid() : null)).toList();
        var familiar = items.stream().map(o -> new Card(clue(o.getDescription(), o.getCategory().name())
                + " · " + clue(o.getUsualLocation(), mask(o.getName())), o.getName(), photos.contains(o.getUuid()) ? o.getUuid() : null)).toList();
        var all = Stream.of(names, familiar, locations).flatMap(Collection::stream).toList();
        var deck = new HashMap<String,List<Card>>();
        deck.put("MEMORY_MATCH", names);
        deck.put("FACE_NAME_MATCH", names);
        deck.put("FAMILY_RECOGNITION", names);
        deck.put("RELATIONSHIP_RECALL", persons.stream().map(p ->
                new Card("How is " + p.getFullName() + " related to you?", relationship(p))).toList());
        deck.put("PLACE_RECOGNITION", locations);
        deck.put("MATCH_IT", Stream.concat(familiar.stream(),locations.stream()).toList());
        deck.put("OBJECT_RECOGNITION", items.stream().filter(o -> o.getUsualLocation() != null)
                .map(o -> new Card("Where do you keep " + o.getName() + "?", o.getUsualLocation())).toList());
        deck.put("SPEAK_RECALL", all);
        deck.put("REVEAL_REMEMBER", all.stream().map(c -> new Card(c.prompt() + " · " + mask(c.answer()), c.answer(), c.photo())).toList());
        deck.put("ROUTINE_RECALL", events.stream().map(m -> new Card(m.getDescription(), m.getTitle())).toList());
        deck.put("WHO_VISITED", events.stream().map(m -> new Card("Who joined you for " + m.getTitle() + "?",
                String.join(", ", m.getPeople().stream().filter(p -> p.isIncludeInGames() && p.getDeletedAt() == null)
                        .map(Person::getFullName).sorted().toList()))).filter(c -> !c.answer().isBlank()).toList());
        var dates = new TreeMap<java.time.LocalDate,Card>();
        events.forEach(m -> dates.put(m.getOccurredOn(), new Card(m.getOccurredOn().toString(), m.getTitle())));
        deck.put("MEMORY_TIMELINE", List.copyOf(dates.values()));
        deck.put("PATTERN_SEQUENCE", List.of(new Card("●  ▲  ●  ▲  ●  ?", "▲"), new Card("■  ●  ■  ●  ■  ?", "●"),
                new Card("◆  ■  ◆  ■  ◆  ?", "■"), new Card("▲  ◆  ▲  ◆  ▲  ?", "◆")));
        deck.put("ATTENTION_FOCUS", Stream.of("●", "◉", "◎", "○", "◍", "◌")
                .map(x -> new Card("Find this symbol   " + x, x)).toList());
        // Hide ambiguous clues and repeated answers.
        deck.replaceAll((code, cards) -> {
            var seen = new HashSet<String>();
            var counts = cards.stream().collect(java.util.stream.Collectors.groupingBy(Card::prompt,
                    java.util.stream.Collectors.counting()));
            return cards.stream().filter(c -> (c.photo() != null || counts.get(c.prompt()) == 1) && seen.add(c.answer())).toList();
        });
        return deck;
    }

    public boolean ready(Game game, Map<String,List<Card>> deck) {
        int minimum = Math.max(2, Objects.requireNonNullElse(game.getMinContentItems(), (short) 2));
        return deck.getOrDefault(game.getCode(), List.of()).size() >= minimum;
    }

    public Round generate(Game game, short difficulty, List<Card> source) {
        var cards = new ArrayList<>(source);
        boolean timeline = game.getCode().equals("MEMORY_TIMELINE");
        if (!timeline) Collections.shuffle(cards);
        var selected = cards.subList(0, Math.min(cards.size(), difficulty + 1));
        var answers = selected.stream().map(Card::answer).toList();
        var questions = new ArrayList<Question>();
        for (int i = 0; i < selected.size(); i++) {
            var choices = new ArrayList<>(answers);
            Collections.shuffle(choices);
            String prompt = timeline ? "Which event came " + (i == 0 ? "first" : "next") + "? " + selected.get(i).prompt()
                    : selected.get(i).prompt();
            var photo = selected.get(i).photo();
            if (photo != null && (game.getCode().equals("FACE_NAME_MATCH") || game.getCode().equals("MEMORY_MATCH")))
                prompt = "Who is in this photo?";
            questions.add(new Question(prompt, choices, photo));
        }
        return new Round(game.getCode(), difficulty, questions, answers);
    }
}
