package com.sih.nivara;

import com.sih.nivara.support.EmbeddedPostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import javax.imageio.ImageIO;
import static org.junit.jupiter.api.Assertions.*;

class GamePhotoIntegrationTest extends EmbeddedPostgresIntegrationTest {
    @Test
    void photoIsPrivateAndRemovedFromPlayWhenExcluded() throws Exception {
        String owner = caregiverToken("Carer");
        String patient = createPatient(owner,"One");
        String other = createPatient(owner,"Two");
        String token = patientToken(owner, patient);
        String second = patientToken(owner, other);
        String base = "/api/patients/" + patient;
        String body = "{\"fullName\":\"Mira\",\"relationship\":\"SIBLING\",\"includeInGames\":true}";
        String id = text(expect(201,"POST",base+"/people",owner,body).body(),"uuid");
        expect(201,"POST",base+"/people",owner,body.replace("Mira","Asha"));
        String photo = base + "/photos/" + id;
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(8,8,BufferedImage.TYPE_INT_RGB),"jpeg",bytes);
        String payload = "{\"jpeg\":\"" + Base64.getEncoder().encodeToString(bytes.toByteArray()) + "\"}";
        expect(400,"PUT",photo,owner,"{\"jpeg\":\"invalid\"}");
        expect(404,"PUT","/api/patients/"+other+"/photos/"+id,owner,payload);
        expect(204,"PUT",photo,owner,payload);
        expect(403,"PUT",photo,token,payload);
        expect(200,"GET","/api/me/photos/"+id,token,null);
        expect(404,"GET","/api/me/photos/"+id,second,null);
        var round = expect(200,"POST","/api/me/games",token,"{\"code\":\"MEMORY_MATCH\",\"difficulty\":1}").body();
        assertTrue(round.get("questions").toString().contains(id));
        expect(200,"PUT","/api/people/"+id,owner,body.replace("true","false"));
        expect(404,"GET","/api/me/photos/"+id,token,null);
        expect(200,"GET",photo,owner,null);
        expect(204,"DELETE",photo,owner,null);
        expect(404,"GET",photo,owner,null);
    }
}
