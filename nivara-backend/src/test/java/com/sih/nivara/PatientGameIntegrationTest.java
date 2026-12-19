package com.sih.nivara;

import com.sih.nivara.support.EmbeddedPostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import java.util.concurrent.CompletableFuture;
import static org.junit.jupiter.api.Assertions.*;

class PatientGameIntegrationTest extends EmbeddedPostgresIntegrationTest {
    @Test
    void simultaneousOfflineUploadsStoreOneResult() {
        String owner = caregiverToken("Owner");
        String patient = createPatient(owner, "Offline player");
        String path = "/api/patients/" + patient + "/game-results";
        String request = """
                {"uuid":"%s","gameCode":"PATTERN_SEQUENCE","status":"COMPLETED","difficultyLevel":1,
                 "startedAt":"2025-01-01T01:00:00Z","completedAt":"2025-01-01T01:00:10Z",
                 "durationMs":10000,"score":1,"totalQuestions":1,"correctAnswers":1}
                """.formatted(java.util.UUID.randomUUID());
        var calls = java.util.stream.IntStream.range(0, 5).mapToObj(i ->
                CompletableFuture.supplyAsync(() -> call("POST",path,owner,request).status())).toList();
        assertEquals(java.util.List.of(200,200,200,200,201),
                calls.stream().map(CompletableFuture::join).sorted().toList());
        assertEquals(1, expect(200,"GET",path,owner,null).body().size());
    }

    @Test
    void everyGameChecksContentAndRecordsAnAttempt() {
        String owner = caregiverToken("Demo Owner");
        String patient = createPatient(owner, "Player");
        String player = patientToken(owner,patient);
        String base = "/api/me/games";
        String path = "/api/patients/" + patient;
        var empty = expect(200,"GET",base,player,null).body();
        assertEquals(14,empty.size());
        for (var game : empty) {
            String code = text(game,"code");
            assertEquals(code.equals("PATTERN_SEQUENCE") || code.equals("ATTENTION_FOCUS"), game.get("ready").asBoolean());
        }
        for (int i = 1; i <= 4; i++) {
            String relationship = new String[]{"SON","DAUGHTER","SIBLING","FRIEND"}[i-1];
            var person = expect(201,"POST",path+"/people",owner, """
                    {"fullName":"Person %d","calledAs":"Friend %d","relationship":"%s","includeInGames":true}
                    """.formatted(i,i,relationship)).body();
            expect(201,"POST",path+"/places",owner, """
                    {"name":"Place %d","placeType":"HOME","description":"Town %d","includeInGames":true}
                    """.formatted(i,i));
            expect(201,"POST",path+"/objects",owner, """
                    {"name":"Item %d","category":"OTHER","usualLocation":"Room %d","includeInGames":true}
                    """.formatted(i,i));
            expect(201,"POST",path+"/memories",owner, """
                    {"title":"Event %d","description":"Visit %d","memoryType":"VISIT","source":"CAREGIVER",
                     "occurredOn":"2025-01-0%d","languageCode":"en","peopleUuids":["%s"],"includeInGames":true}
                    """.formatted(i,i,i,text(person,"uuid")));
        }
        for (var game : expect(200,"GET",base,player,null).body()) {
            String code = text(game,"code");
            assertTrue(game.get("ready").asBoolean(),code);
            var round = expect(200,"POST",base,player,"{\"code\":\""+code+"\",\"difficulty\":1}").body();
            var questions = round.get("questions");
            var first = questions.get(0).get("choices").get(0);
            var second = questions.get(1).get("choices").get(0);
            expect(200,"POST",base+"/"+text(round,"id")+"/submit",player,
                    "{\"code\":\""+code+"\",\"status\":\"COMPLETED\",\"answers\":["+first+","+second+"]}");
        }
        assertEquals(14, expect(200,"GET",path+"/progress",owner,null).body().get("gamesCompleted").asInt());
    }

    @Test
    void scopedRoundsAndRecommendations() {
        String owner = caregiverToken("Demo Owner");
        String patient = createPatient(owner, "Demo Player");
        String player = patientToken(owner, patient);
        String other = patientToken(owner, createPatient(owner, "Other Player"));
        String base = "/api/me/games";
        String start = "{\"code\":\"MEMORY_MATCH\",\"difficulty\":1}";
        expect(409, "POST", base, player, start);
        expect(403, "GET", base, owner, null);
        assertNotEquals("MEMORY_MATCH", text(expect(200,"POST",base+"/recommendations",player,null).body(),"code"));
        String path = "/api/patients/" + patient;
        expect(400,"POST",path+"/people",owner,"{\"fullName\":\"Bad\\u0000name\",\"relationship\":\"SON\"}");
        for (String name : new String[]{"Mira","Arun"}) {
            expect(201,"POST",path+"/people",owner,
                    "{\"fullName\":\"" + name + "\",\"relationship\":\"FRIEND\",\"includeInGames\":true}");
        }
        assertEquals("MEMORY_MATCH", text(expect(200,"POST",base+"/recommendations",player,null).body(),"code"));
        var game = expect(200,"POST",base,player,start).body();
        String session = base + "/" + text(game,"id");
        String hint = session + "/hint?index=0&level=3";
        expect(404,"POST",hint,other,null);
        String one = text(expect(200,"POST",hint,player,null).body(),"hint");
        String two = text(expect(200,"POST",hint.replace("index=0","index=1"),player,null).body(),"hint");
        String submission = "{\"code\":\"MEMORY_MATCH\",\"status\":\"COMPLETED\",\"answers\":[\"" + one + "\",\"" + two + "\"]}";
        expect(404,"POST",session+"/submit",other,submission);
        expect(409,"POST",session+"/submit",player,submission.replace("MEMORY_MATCH","MATCH_IT"));
        var concurrent = CompletableFuture.supplyAsync(() -> expect(200,"POST",session+"/submit",player,submission).body());
        var saved = expect(200,"POST",session+"/submit",player,submission).body();
        assertEquals(saved, concurrent.join());
        assertEquals(2, saved.get("score").asInt());
        assertEquals(1, expect(200,"GET",path+"/game-results",owner,null).body().size());
        String abandoned = text(expect(200,"POST",base,player,start).body(),"id");
        expect(200,"POST",base+"/"+abandoned+"/submit",player,
                "{\"code\":\"MEMORY_MATCH\",\"status\":\"ABANDONED\",\"answers\":[]}");
        var progress = expect(200,"GET",path+"/progress",owner,null).body();
        assertEquals(1,progress.get("gamesCompleted").asInt());
        assertEquals(1,progress.get("gamesAbandoned").asInt());
        assertEquals(100,progress.get("averageAccuracy").asInt());
        assertEquals(2, expect(200,"POST",base+"/recommendations",player,null).body().get("difficulty").asInt());
    }
}
