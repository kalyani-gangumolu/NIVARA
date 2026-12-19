package com.sih.nivara.game.service;

import com.sih.nivara.entity.*;
import com.sih.nivara.service.*;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import java.util.function.Predicate;
import static java.util.stream.Collectors.toSet;

/** Only opted-in content is considered. A picture belongs to one subject, including a dated event. */
@Service
public class PlayLibrary {
    private final PersonService people;
    private final PlaceService places;
    private final PersonalObjectService objects;
    private final MemoryService events;
    private final PlayRepository repo;

    public PlayLibrary(PersonService people, PlaceService places, PersonalObjectService objects,
                       MemoryService events, PlayRepository repo) {
        this.people = people;
        this.places = places;
        this.objects = objects;
        this.events = events;
        this.repo = repo;
    }

    public record Entry(UUID id, String kind, String label, String context, LocalDate date, boolean photo) {}
    public record Album(List<Entry> entries, Map<UUID,UUID> related,Map<UUID,String> songs) {
        List<Entry> select(Predicate<Entry> eligible) {
            var names = new HashSet<String>();
            return entries.stream().filter(eligible).filter(e -> names.add(e.label().strip().toLowerCase(Locale.ROOT))).toList();
        }
    }

    public void song(Patient patient, UUID event,byte[] samples,String continuation) {
        var memory=events.findByUuidAndPatient(event,patient).filter(m->m.getDeletedAt()==null)
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (samples!=null && samples.length%2!=0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        repo.song(memory.getId(),samples,continuation);
    }

    public byte[] audio(Patient patient,UUID event) { return repo.audio(patient,event); }

    public Album load(Patient patient) {
        var photos = repo.photos(patient);
        var data = new ArrayList<Entry>();
        var links = new HashMap<UUID,UUID>();
        for (var p : people.findByPatient(patient)) {
            if (!p.isIncludeInGames() || p.getDeletedAt()!=null) continue;
            var relation = Objects.requireNonNullElse(p.getRelationshipLabel(),p.getRelationship().name())
                    .replace('_',' ').toLowerCase(Locale.ROOT);
            data.add(new Entry(p.getUuid(),"person",p.getFullName(),relation,null,photos.contains(p.getUuid())));
        }
        for (var p : places.findByPatient(patient)) {
            if (p.isIncludeInGames() && p.getDeletedAt()==null)
                data.add(new Entry(p.getUuid(),"place",p.getName(),Objects.requireNonNullElse(p.getDescription(),""),
                        null,photos.contains(p.getUuid())));
        }
        for (var o : objects.findByPatient(patient)) {
            if (o.isIncludeInGames() && o.getDeletedAt()==null)
                data.add(new Entry(o.getUuid(),"object",o.getName(),Objects.requireNonNullElse(o.getUsualLocation(),""),
                        null,photos.contains(o.getUuid())));
        }
        var allowed = data.stream().filter(Entry::photo).map(Entry::id).collect(toSet());
        for (var m : events.findByPatient(patient)) {
            if (!m.isIncludeInGames() || m.getDeletedAt()!=null) continue;
            data.add(new Entry(m.getUuid(),"event",m.getTitle(),m.getDescription(),m.getOccurredOn(),photos.contains(m.getUuid())));
            if (m.getPlace()!=null && allowed.contains(m.getPlace().getUuid())) {
                for (var object : m.getObjects()) if (allowed.contains(object.getUuid()))
                    links.put(object.getUuid(),m.getPlace().getUuid());
            }
        }
        return new Album(data,links,repo.songs(patient));
    }
}
