package com.sih.nivara.controller;

import com.sih.nivara.security.CurrentUserProvider;
import com.sih.nivara.security.JwtTokenService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/push")
public class BrowserPushController {
    private final JdbcTemplate db;
    private final CurrentUserProvider users;
    private final String key;

    public BrowserPushController(JdbcTemplate db, CurrentUserProvider users,
            @Value("${PUSH_PUBLIC_KEY:}") String key, @Value("${PUSH_ENABLED:false}") boolean enabled) {
        this.db = db;
        this.users = users;
        this.key = enabled ? key : "";
    }

    public record Subscription(@NotBlank @Size(max=2048)
            @Pattern(regexp="https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|web[.]push[.]apple[.]com)/[A-Za-z0-9_./:=-]+")
            String endpoint) {}

    @GetMapping
    public Map<String,String> config() { return Map.of("publicKey", key); }

    @PostMapping("/unsubscribe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsubscribe(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Subscription subscription) {
        String device = jwt.getClaimAsString(JwtTokenService.DEVICE_CLAIM);
        db.update("delete from browser_push where account_id=? and endpoint=? and device_uuid is not distinct from ?::uuid",
                users.currentUser().orElseThrow().getId(), subscription.endpoint(), device);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void subscribe(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Subscription subscription) {
        if (key.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        String device = jwt.getClaimAsString(JwtTokenService.DEVICE_CLAIM);
        int count = db.update("""
                insert into browser_push(account_id, device_uuid, endpoint) values (?,?,?)
                on conflict(endpoint) do update set device_uuid=excluded.device_uuid
                where browser_push.account_id=excluded.account_id
                """, users.currentUser().orElseThrow().getId(), device == null ? null : UUID.fromString(device), subscription.endpoint());
        if (count == 0) throw new ResponseStatusException(HttpStatus.CONFLICT);
    }
}
