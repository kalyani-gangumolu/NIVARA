package com.sih.nivara.game.service;

import org.springframework.stereotype.Component;
import java.util.*;
import static com.sih.nivara.game.service.PlayLibrary.*;
import static java.util.stream.Collectors.toMap;

@Component
public class PlayGenerator {
    public record Level(int number, String mode, String need) {}
    public record GameInfo(String code, String name, List<Level> levels) {}
    public record Choice(String label, UUID photo) {}
    public record Question(String prompt, UUID photo, List<Choice> choices, UUID song) {
        Question(String prompt, UUID photo, List<Choice> choices) { this(prompt,photo,choices,null); }
    }
    // Key and subject are private to the stored round.
    record Step(Question view, Entry subject, int key, String answer) {}
    record Deck(String code, short difficulty, List<Step> steps) {}

    private static Level level(int n, String mode, boolean ready, String need) {
        return new Level(n,mode, ready ? "" : need);
    }

    static List<Entry> photos(Album a) {
        return a.select(e -> e.photo() && !e.kind().equals("event"));
    }
    static List<Entry> dated(Album a) {
        var seen = new HashSet<java.time.LocalDate>();
        return a.entries().stream().filter(e -> e.photo() && e.date()!=null && seen.add(e.date()))
                .sorted(Comparator.comparing(Entry::date)).toList();
    }
    static List<Entry> faces(Album a) {
        return a.select(e -> e.photo() && e.kind().equals("person"));
    }
    static List<Entry> objects(Album a) {
        return a.select(e -> e.kind().equals("object") && !e.context().isBlank());
    }
    static List<Entry> linked(Album a) {
        return a.select(e -> a.related().containsKey(e.id()));
    }

    public List<GameInfo> catalog(Album a) {
        int count = photos(a).size(), events = dated(a).size(), people = faces(a).size();
        boolean links = a.related().values().stream().distinct().count() >= 2 && !linked(a).isEmpty();
        String two = "Add two named photos of people, places or objects.";
        return List.of(
            new GameInfo("MEMORY_MATCH","Memory Match",List.of(
                level(1,"2 pairs",count>=2,two),level(2,"4 pairs",count>=4,"Add four different photos."),
                level(3,"6 pairs",count>=6,"Add six different photos."))),
            new GameInfo("MEMORY_TIMELINE","Memory Timeline",List.of(
                level(1,"2 photos",events>=2,"Add two event photos with different dates."),
                level(2,"3 photos",events>=3,"Add three dated event photos."),
                level(3,"4–5 photos",events>=4,"Add four or five event photos on different dates."))),
            new GameInfo("REVEAL_REMEMBER","Reveal & Remember",List.of(
                level(1,"Mostly visible",count>=2,two),level(2,"Half hidden",count>=2,two),
                level(3,"Mostly hidden",count>=2,two))),
            new GameInfo("FAMILY_RECOGNITION","Family Member Recognition",List.of(
                level(1,"Two people",people>=2,"Add two named people with photos."),
                level(2,"Three or four people",people>=3,"Add three people with photos."),
                level(3,"People and relationships",people>=5 && faces(a).stream().map(Entry::context).distinct().count()>1,
                    "Add five people with photos and at least two different relationships."))),
            new GameInfo("MATCH_IT","Match It",List.of(
                level(1,"Same picture",count>=2,two),
                level(2,"Related pictures",links,"Link pictured objects to two different pictured places in events."),
                level(3,"Pictures and words",count>=2,two))),
            new GameInfo("SPEAK_RECALL","Speak & Recall",List.of(
                level(1,"Name It",count>0,"Add one named photo."),
                level(2,"Complete the Sentence",!objects(a).isEmpty(),"Add an object and its usual location."),
                level(3,"Recall & Answer",!objects(a).isEmpty() || !faces(a).isEmpty(),"Add a person with a photo or an object with a location."),
                level(4,"Remember & Speak",count>0,"Add one named photo."),
                level(5,"Sing & Recall",!a.songs().isEmpty(),"Add a song clip and the next words to an event.")))
        );
    }

    private static <T> List<T> draw(List<T> source,int limit) {
        var list = new ArrayList<>(source);
        Collections.shuffle(list);
        return list.stream().limit(limit).toList();
    }

    private static Step choose(Entry subject,String prompt,UUID image,List<Entry> pool,Entry target,
                               boolean pictures,boolean relation,int count) {
        var options = new ArrayList<Choice>();
        for (var item : draw(pool,pool.size())) {
            var option = pictures ? new Choice("",item.id()) : new Choice(relation ? item.context() : item.label(),null);
            if (!options.contains(option)) options.add(option);
        }
        var correct = pictures ? new Choice("",target.id()) : new Choice(relation ? target.context() : target.label(),null);
        options.remove(correct);
        options = new ArrayList<>(options.stream().limit(count-1).toList());
        options.add(correct);
        Collections.shuffle(options);
        return new Step(new Question(prompt,image,options),subject,options.indexOf(correct),
                relation ? target.context() : target.label());
    }

    Deck generate(Album a,String code,short d) {
        var steps = new ArrayList<Step>();
        var pictures = photos(a);
        switch (code) {
            case "MEMORY_MATCH" -> {
                var picked = draw(pictures,d*2);
                var board = new ArrayList<Choice>();
                for (var e : picked) {
                    board.add(new Choice("",e.id()));
                    board.add(new Choice("",e.id()));
                }
                Collections.shuffle(board);
                var q = new Question("Find two matching pictures",null,board);
                for (var e : picked) steps.add(new Step(q,e,board.indexOf(new Choice("",e.id())),e.label()));
            }
            case "MEMORY_TIMELINE" -> {
                var ordered = draw(dated(a),d==3 ? 5 : d+1).stream().sorted(Comparator.comparing(Entry::date)).toList();
                var board = new ArrayList<>(ordered.stream().map(e -> new Choice(e.label(),e.id())).toList());
                Collections.shuffle(board);
                if (board.getFirst().photo().equals(ordered.getFirst().id())) Collections.rotate(board,1);
                for (var e : ordered) steps.add(new Step(new Question(steps.isEmpty() ? "Which happened first?" : "What happened next?",null,board),
                    e,board.indexOf(new Choice(e.label(),e.id())),e.label()));
            }
            case "REVEAL_REMEMBER" -> {
                for (var e : draw(pictures,3)) steps.add(choose(e,"What can you see?",e.id(),pictures,e,false,false,d+1));
            }
            case "FAMILY_RECOGNITION" -> {
                var pool = draw(faces(a),d==1 ? 2 : d==2 ? 4 : 6);
                for (var e : pool) {
                    boolean relation = d==3 && steps.size()%2==1;
                    steps.add(choose(e,relation ? "How is "+e.label()+" related to you?" : "Who is this?",
                            e.id(),relation ? faces(a) : pool,e,false,relation,4));
                }
            }
            case "MATCH_IT" -> {
                if (d==2) {
                    var byId = a.entries().stream().collect(toMap(Entry::id,e -> e));
                    var places = a.related().values().stream().distinct().map(byId::get).toList();
                    for (var e : draw(linked(a),4)) {
                        var target = byId.get(a.related().get(e.id()));
                        steps.add(choose(e,"Which place goes with this object?",e.id(),places,target,true,false,3));
                    }
                } else for (var e : draw(pictures,4)) {
                    boolean word = d==3 && steps.size()%2==1;
                    steps.add(choose(e,d==1 ? "Find the same picture" : word ? "Find "+e.label() : "Choose the matching word",
                        word ? null : e.id(),pictures,e,d==1 || word,false,d==1 ? 2 : 4));
                }
            }
            case "SPEAK_RECALL" -> {
                if (d==5) {
                    for (var e : draw(a.entries().stream().filter(item -> a.songs().containsKey(item.id())).toList(),3))
                        steps.add(new Step(new Question("Listen, then continue the song",null,List.of(),e.id()),e,-1,a.songs().get(e.id())));
                    break;
                }
                var pool = new ArrayList<>(d==2 || d==3 ? objects(a) : pictures);
                if (d==3) pool.addAll(faces(a));
                for (var e : draw(pool,4)) {
                    String prompt = switch (d) {
                        case 2 -> "I keep my "+e.label()+" in …";
                        case 3 -> e.kind().equals("person") ? "How is "+e.label()+" related to you?" : "Where do you keep your "+e.label()+"?";
                        case 4 -> "Remember this picture. What did you see?";
                        default -> "Can you name this picture?";
                    };
                    boolean context = d==2 || d==3;
                    steps.add(new Step(new Question(prompt,context ? null : e.id(),List.of()),e,-1,context ? e.context() : e.label()));
                }
            }
            default -> throw new IllegalArgumentException();
        }
        return new Deck(code,d,steps);
    }
}
