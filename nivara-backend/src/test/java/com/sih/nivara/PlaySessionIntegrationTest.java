package com.sih.nivara;

import com.sih.nivara.support.EmbeddedPostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import javax.imageio.ImageIO;
import static org.junit.jupiter.api.Assertions.*;

class PlaySessionIntegrationTest extends EmbeddedPostgresIntegrationTest {
    private static final String ROOT="/api/me/games/";
    private String owner,player,path;

    String add(String kind,String body,int colour) throws Exception {
        var id=text(expect(201,"POST",path+"/"+kind,owner,body).body(),"uuid");
        var bytes=new ByteArrayOutputStream();
        var image=new BufferedImage(10,10,BufferedImage.TYPE_INT_RGB);
        for (int x=0;x<10;x++) for (int y=0;y<10;y++) image.setRGB(x,y,colour*125934);
        ImageIO.write(image,"jpeg",bytes);
        expect(204,"PUT",path+"/photos/"+id,owner,"{\"jpeg\":\""+Base64.getEncoder().encodeToString(bytes.toByteArray())+"\"}");
        return id;
    }
    String move(JsonNode state,String action) {
        return "{\"revision\":"+state.get("revision").asInt()+","+action+"}";
    }

    @Test void allLevelsArePlayableAndReplaySafe() throws Exception {
        owner=caregiverToken("Game owner");
        String patient=createPatient(owner,"Player");
        path="/api/patients/"+patient;
        player=patientToken(owner,patient);
        var other=patientToken(owner,createPatient(owner,"Other"));
        var help = expect(200,"POST","/api/me/help",player,"{}").body();
        assertEquals(help,expect(200,"POST","/api/me/help",player,"{}").body());
        expect(403,"POST","/api/me/help",owner,"{}");
        var empty=expect(200,"GET",ROOT+"library",player,null).body();
        assertEquals(6,empty.size());
        for (var game:empty) for (var level:game.get("levels")) assertFalse(text(level,"need").isBlank());
        expect(409,"POST",ROOT+"sessions",player,"{\"code\":\"MEMORY_MATCH\",\"difficulty\":1}");
        for(int i=1;i<=5;i++) {
            add("people","""
              {"fullName":"Person %d","relationship":"%s","includeInGames":true}
              """.formatted(i,i==1?"SON":"DAUGHTER"),i);
            String place=add("places","""
              {"name":"Place %d","placeType":"HOME","includeInGames":true}
              """.formatted(i),i+5);
            String object=add("objects","""
              {"name":"Object %d","usualLocation":"Room %d","category":"OTHER","includeInGames":true}
              """.formatted(i,i),i+10);
            var event=add("memories","""
              {"title":"Event %d","description":"Visit","memoryType":"VISIT","source":"CAREGIVER",
              "occurredOn":"2025-01-0%d","languageCode":"en","placeUuid":"%s","objectUuids":["%s"],"includeInGames":true}
              """.formatted(i,i,place,object),i+15);
            if(i==1) {
                expect(204,"PUT",path+"/songs/"+event,owner,"{\"samples\":\"AAAAAA==\",\"continuation\":\"The garden blooms\"}");
                expect(200,"GET","/api/me/songs/"+event,player,null);
                expect(404,"GET","/api/me/songs/"+event,other,null);
            }
        }
        assertEquals(20,expect(200,"GET",ROOT+"gallery",player,null).body().size());
        assertEquals(0,expect(200,"GET",ROOT+"gallery",other,null).body().size());
        int count=0;
        for (var game:expect(200,"GET",ROOT+"library",player,null).body()) {
            var code=text(game,"code");
            for(var level:game.get("levels")) {
                assertEquals("",text(level,"need"));
                int d=level.get("number").asInt();
                var round=expect(200,"POST",ROOT+"sessions",player,"{\"code\":\""+code+"\",\"difficulty\":"+d+"}").body();
                String endpoint=ROOT+"sessions/"+text(round,"id");
                expect(404,"POST",endpoint,other,move(round,"\"type\":\"stop\""));
                if(code.equals("MEMORY_MATCH")) assertEquals(4*d,round.get("question").get("choices").size());
                if(code.equals("MEMORY_TIMELINE")) assertEquals(d==3?5:d+1,round.get("total").asInt());
                if(count==0){
                    var cards=round.get("question").get("choices");
                    int j=text(cards.get(0),"photo").equals(text(cards.get(1),"photo"))?2:1;
                    round=expect(200,"POST",endpoint,player,move(round,"\"type\":\"answer\",\"choice\":0,\"second\":"+j)).body();
                    assertEquals(0,round.get("index").asInt());
                }
                String last="";
                int guard=0;
                while(text(round,"status").equals("PLAYING")){
                    assertTrue(++guard<=6);
                    for(int h=1;h<=3;h++){
                        round=expect(200,"POST",endpoint,player,move(round,"\"type\":\"hint\"")).body();
                        assertEquals(h,round.get("hint").get("level").asInt());
                    }
                    var marks=round.get("hint").get("highlight");
                    String clue=text(round.get("hint"),"text");
                    String answer=code.equals("SPEAK_RECALL") ? "\"spoken\":\""+clue.substring(5,clue.length()-2)+"\""
                        : "\"choice\":"+marks.get(0).asInt()+(marks.size()==2?",\"second\":"+marks.get(1).asInt():"");
                    last=move(round,"\"type\":\"answer\","+answer);
                    round=expect(200,"POST",endpoint,player,last).body();
                }
                assertEquals("COMPLETED",text(round,"status"));
                assertEquals(round.get("total").asInt()-(count==0?1:0),round.get("score").asInt());
                expect(200,"POST",endpoint,player,last);
                count++;
            }
        }
        assertEquals(20,count);
        assertEquals(count,expect(200,"GET",path+"/game-results",owner,null).body().size());
        expect(200,"POST",ROOT+"library/recommendations",player,"{}");
    }
}
