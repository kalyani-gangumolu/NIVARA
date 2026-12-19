package com.sih.nivara.game.service;

import com.sih.nivara.dto.request.*;
import com.sih.nivara.entity.*;
import com.sih.nivara.entity.enums.GameResultStatus;
import com.sih.nivara.repository.GameRecommendationRepository;
import com.sih.nivara.service.GameResultService;
import com.sih.nivara.service.GameService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.time.*;
import java.util.*;
import static com.sih.nivara.game.service.PlayGenerator.*;
import static com.sih.nivara.game.service.PlayLibrary.Entry;

@Service
@Transactional
public class PlaySessionService {
    private final PlayLibrary library;
    private final PlayGenerator generator;
    private final PlayRepository repository;
    private final JsonMapper json;
    private final GameResultService results;
    private final GameService games;
    private final GameRecommendationRepository recommendations;
    public PlaySessionService(PlayLibrary library,PlayGenerator generator,PlayRepository repository,
            JsonMapper json,GameResultService results,GameService games,GameRecommendationRepository recommendations) {
        this.library=library;
        this.generator=generator;
        this.repository=repository;
        this.json=json;
        this.results=results;
        this.games=games;
        this.recommendations=recommendations;
    }

    public record Hint(int level,String text,List<Integer> highlight) {}
    public record Action(int revision,String type,Integer choice,Integer second,String spoken) {}
    public record View(UUID id,String code,short difficulty,int revision,int index,int total,Question question,
                       List<Integer> used,Hint hint,String feedback,String status,int score) {}
    public record Pick(String code,short difficulty,String reason) {}

    // Only View crosses the HTTP boundary. Never persist a patient's recording or transcript.
    static class State {
        public Deck deck;
        public Instant start;
        public int revision,attempts,hints,skipped;
        public Hint hint;
        public String feedback="",status="PLAYING";
        public List<Integer> used=new ArrayList<>();
        public List<GameResultAnswerRequest> answers=new ArrayList<>();

        boolean pairs() { return deck.code().equals("MEMORY_MATCH"); }
        int position() { return answers.size()+skipped; }
        Step current() { return deck.steps().get(position()); }
        int score() { return (int)answers.stream().filter(GameResultAnswerRequest::correct).count(); }
        View view(UUID id) {
            return new View(id,deck.code(),deck.difficulty(),revision,position(),deck.steps().size(),
                status.equals("PLAYING") ? current().view() : null,used,hint,feedback,status,score());
        }
    }

    public List<Entry> gallery(Patient p) { return library.load(p).entries(); }
    public List<GameInfo> catalog(Patient p) {
        var active=games.findActive().stream().map(Game::getCode).toList();
        return generator.catalog(library.load(p)).stream().filter(g -> active.contains(g.code())).toList();
    }

    public Pick recommend(Patient p) {
        var options=catalog(p).stream().filter(g->g.levels().stream().anyMatch(l->l.need().isEmpty())).toList();
        if (options.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        var recent=results.findByPatient(p).stream().filter(r->r.getStatus()==GameResultStatus.COMPLETED &&
            r.getTotalQuestions()>0 && options.stream().anyMatch(g->g.code().equals(r.getGame().getCode()))).toList();
        var code=recent.isEmpty()?options.getFirst().code():recent.getFirst().getGame().getCode();
        var history=recent.stream().filter(r->code.equals(r.getGame().getCode())).limit(5).toList();
        double accuracy=history.stream().mapToDouble(r->(double)r.getCorrectAnswers()/r.getTotalQuestions()).average().orElse(0);
        boolean assisted=history.stream().mapToInt(GameResult::getHintsUsed).sum()>=2*history.size();
        int target=history.isEmpty()?1:history.getFirst().getDifficultyLevel()+(accuracy<.5 || assisted ? -1 : accuracy>=.8 ? 1 : 0);
        var info=options.stream().filter(g->g.code().equals(code)).findFirst().orElseThrow();
        short level=(short)info.levels().stream().filter(l->l.need().isEmpty())
            .min(Comparator.comparingInt(l->Math.abs(l.number()-target))).orElseThrow().number();
        var game=games.findByCode(code).orElseThrow();
        String reason=history.isEmpty()?"Start with familiar memories.":assisted?"Let’s take it gently today.":
            "You matched "+Math.round(accuracy*100)+"% on your recent rounds.";
        var recommendation=new GameRecommendation(p,game,game.getCognitiveDomain(),level,"photo-rules-v1");
        recommendation.setValidUntil(Instant.now().plus(Duration.ofDays(1)));
        recommendation.setReason(reason);
        recommendations.save(recommendation);
        return new Pick(code,level,reason);
    }

    public View start(Patient patient,String code,short difficulty) {
        var album=library.load(patient);
        var game=games.findByCode(code).filter(Game::isActive).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        boolean ready=generator.catalog(album).stream().filter(g->g.code().equals(code)).flatMap(g->g.levels().stream())
            .anyMatch(l->l.number()==difficulty && l.need().isEmpty());
        if (!ready || difficulty>game.getMaxDifficulty() || difficulty<game.getMinDifficulty())
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        var s=new State();
        s.deck=generator.generate(album,code,difficulty);
        s.start=Instant.now();
        UUID id=UUID.randomUUID();
        repository.create(patient,id,json.writeValueAsString(s));
        return s.view(id);
    }

    private static void check(boolean ok) {
        if (!ok) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    public View act(Patient patient,UUID id,Action action) {
        var s=json.readValue(repository.lock(patient,id),State.class);
        // Replayed requests receive the most recent snapshot without counting a second attempt.
        if (s.status.equals("PLAYING") && !"stop".equals(action.type())) {
            var allowed = repository.eligible(patient);
            if (s.current().view().song()!=null && !s.current().answer().equals(repository.songs(patient).get(s.current().view().song())))
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            if (s.deck.steps().stream().anyMatch(step -> !allowed.containsKey(step.subject().id()) ||
                    (step.subject().photo() && !allowed.get(step.subject().id())) ||
                    step.view().choices().stream().anyMatch(c -> c.photo()!=null && !allowed.getOrDefault(c.photo(),false))))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Memories have changed. End this round and start again.");
        }
        if (action.revision()<s.revision) return s.view(id);
        check(action.revision()==s.revision && s.status.equals("PLAYING") && action.type()!=null);
        s.feedback="";
        switch (action.type()) {
            case "hint" -> hint(s);
            case "answer" -> answer(s,action);
            case "skip" -> {
                if (s.pairs()) {
                    var board=s.current().view().choices();
                    int first=java.util.stream.IntStream.range(0,board.size()).filter(i->!s.used.contains(i)).findFirst().orElseThrow();
                    s.used.add(first);
                    s.used.add(board.lastIndexOf(board.get(first)));
                } else if ("MEMORY_TIMELINE".equals(s.deck.code())) {
                    s.used.add(s.current().key());
                }
                s.skipped++;
                s.attempts=0;
                s.hint=null;
            }
            case "stop" -> s.status="ABANDONED";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (s.position()==s.deck.steps().size()) s.status=s.answers.isEmpty()?"ABANDONED":"COMPLETED";
        if (!s.status.equals("PLAYING")) save(patient,id,s);
        s.revision++;
        repository.update(patient,id,json.writeValueAsString(s),s.hints,s.status.equals("PLAYING")?null:s.status);
        return s.view(id);
    }

    private void hint(State s) {
        var step=s.current();
        int level=s.hint==null?1:s.hint.level()+1;
        check(level<=3);
        String word=step.answer();
        var marks=new ArrayList<Integer>();
        String clue;
        if (s.pairs()) {
            var board=step.view().choices();
            int first=java.util.stream.IntStream.range(0,board.size()).filter(i->!s.used.contains(i)).findFirst().orElseThrow();
            if (level>=2) marks.add(first);
            if (level==3) marks.add(board.lastIndexOf(board.get(first)));
            clue=switch(level) {
                case 1 -> "Try starting with the first hidden card.";
                case 2 -> "Start with the highlighted card.";
                default -> "Try the two highlighted cards together.";
            };
        } else {
            String first=word.substring(0,word.offsetByCodePoints(0,1));
            clue=switch(level) {
                case 1 -> step.subject().date()!=null && step.view().song()==null ? "Look for an event from "+step.subject().date().getYear()+"." : "It begins with “"+first+"”.";
                case 2 -> step.subject().date()!=null && step.view().song()==null ? "Look for "+step.subject().date()+"." : "It starts with "+word.substring(0,word.offsetByCodePoints(0,(word.codePointCount(0,word.length())+1)/2))+"…";
                default -> "Try “"+word+"”.";
            };
            if (level==3 && step.key()>=0) marks.add(step.key());
        }
        s.hints++;
        s.hint=new Hint(level,clue,marks);
    }

    private static String normalize(String text) {
        return text.strip().toLowerCase(Locale.ROOT).replaceAll("[\\p{P}\\s]+"," ");
    }

    private void answer(State s,Action a) {
        Step step=s.current();
        Entry e=step.subject();
        var choices=step.view().choices();
        boolean correct;
        if (s.deck.code().equals("SPEAK_RECALL")) {
            check(a.spoken()!=null && !a.spoken().isBlank() && a.spoken().length()<=500);
            correct=normalize(step.answer()).strip().equals(normalize(a.spoken()).strip());
        } else {
            Integer i=a.choice();
            check(i!=null && i>=0 && i<choices.size() && !s.used.contains(i));
            if (s.pairs()) {
                Integer j=a.second();
                check(j!=null && j>=0 && j<choices.size() && !j.equals(i) && !s.used.contains(j));
                correct=choices.get(i).equals(choices.get(j));
                if (correct) {
                    s.used.add(i);
                    s.used.add(j);
                    e=s.deck.steps().stream().map(Step::subject).filter(x->x.id().equals(choices.get(i).photo())).findFirst().orElseThrow();
                }
            } else correct=i==step.key();
            if (correct && s.deck.code().equals("MEMORY_TIMELINE")) s.used.add(i);
        }
        check(++s.attempts<=3000);
        if (!correct) {
            s.feedback=s.pairs()?"Remember those pictures and try another pair.":"Take your time. Try again or ask for a hint.";
            return;
        }
        s.answers.add(new GameResultAnswerRequest((short)(s.position()+1),s.deck.code(),
            e.kind().equals("event")?e.id():null,e.kind().equals("person")?e.id():null,
            e.kind().equals("place")?e.id():null,e.kind().equals("object")?e.id():null,
            s.attempts==1,(short)s.attempts,null,s.hint!=null,Instant.now()));
        s.feedback="Well done!";
        s.attempts=0;
        s.hint=null;
    }

    private void save(Patient p,UUID id,State s) {
        short total=(short)Math.max(1,s.deck.steps().size()-s.skipped),score=(short)s.score();
        int attempts=s.answers.stream().mapToInt(GameResultAnswerRequest::attempts).sum()+s.attempts;
        Instant end=Instant.now();
        results.record(p,new GameResultCreateRequest(id,s.deck.code(),s.deck.difficulty(),GameResultStatus.valueOf(s.status),
            s.start,end,(int)Duration.between(s.start,end).toMillis(),(int)score,(int)total,total,score,
            (short)(attempts-s.answers.size()),(short)attempts,(short)s.hints,null,false,p.getPreferredLanguage(),s.answers));
    }
}
