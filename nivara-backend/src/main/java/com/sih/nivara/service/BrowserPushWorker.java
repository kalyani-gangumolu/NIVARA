package com.sih.nivara.service;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jwt.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.security.*;
import java.security.interfaces.ECPrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.*;
import java.util.*;

@Component
@ConditionalOnProperty(name = "PUSH_ENABLED", havingValue = "true")
public class BrowserPushWorker {
    private final JdbcTemplate db;
    private final String publicKey;
    private final ECPrivateKey privateKey;
    private final String contact;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();

    public BrowserPushWorker(JdbcTemplate db, @Value("${PUSH_PUBLIC_KEY}") String publicKey,
            @Value("${PUSH_PRIVATE_KEY}") String secret, @Value("${PUSH_CONTACT}") String contact)
            throws GeneralSecurityException {
        this.db = db;
        this.publicKey = publicKey;
        this.contact = contact;
        privateKey = (ECPrivateKey) KeyFactory.getInstance("EC").generatePrivate(
                new PKCS8EncodedKeySpec(Base64.getDecoder().decode(secret)));
    }

    private String authorization(URI endpoint) throws JOSEException {
        var claims = new JWTClaimsSet.Builder().audience("https://" + endpoint.getHost())
                .subject(contact).expirationTime(Date.from(Instant.now().plusSeconds(3600))).build();
        var token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.ES256).type(JOSEObjectType.JWT).build(), claims);
        token.sign(new ECDSASigner(privateKey));
        return "vapid t=" + token.serialize() + ", k=" + publicKey;
    }

    private record Event(long id, String endpoint, String key) {}

    protected int send(HttpRequest request) throws IOException, InterruptedException {
        return client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    @Scheduled(fixedDelayString="PT10S")
    public void deliver() throws InterruptedException, JOSEException {
        db.update("delete from push_receipts where sent_at < now() - interval '1 day'");
        var events = db.query("select * from pending_push limit 50",
                (rs, i) -> new Event(rs.getLong("id"), rs.getString("endpoint"), rs.getString("event_key")));
        for (var event : events) {
            int claimed = db.update("""
                    insert into push_receipts(subscription,event_key)
                    select id,event_key from pending_push where id=? and event_key=? on conflict do nothing
                    """, event.id(), event.key());
            if (claimed == 0) continue;
            URI endpoint = URI.create(event.endpoint());
            var request = HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(5))
                    .header("Authorization", authorization(endpoint)).header("TTL","120")
                    .POST(HttpRequest.BodyPublishers.noBody()).build();
            try {
                int status = send(request);
                if (status == 404 || status == 410) db.update("delete from browser_push where id=?", event.id());
                else if (status == 429 || status >= 500) retry(event);
            } catch (IOException e) { retry(event); }
        }
    }

    private void retry(Event event) {
        db.update("delete from push_receipts where subscription=? and event_key=?", event.id(), event.key());
    }
}
