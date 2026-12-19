package com.sih.nivara;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.util.UUID;
import org.springframework.boot.SpringApplication;

/** Test classpath only. Each launch gets a fresh database and signing key. */
public class LocalDemo {
    public static void main(String[] args) throws Exception {
        boolean live = Boolean.parseBoolean(System.getenv("NIVARA_DEMO_LIVE"));
        var postgres = EmbeddedPostgres.builder().start();
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try { postgres.close(); } catch (java.io.IOException ignored) {}
        }));
        Class<?>[] sources = live ? new Class<?>[]{NivaraBackendApplication.class}
                : new Class<?>[]{NivaraBackendApplication.class, DemoAssistant.class};
        SpringApplication.run(sources, new String[]{
                "--PUSH_ENABLED=" + System.getenv().getOrDefault("NIVARA_DEMO_PUSH", "false"), "--server.address=127.0.0.1", "--server.port=" + (live ? 8081 : 8080),
                "--nivara.cors.allowed-origins=http://localhost:" + (live ? 5174 : 5173),
                "--spring.datasource.url=" + postgres.getJdbcUrl("postgres", "postgres"),
                "--spring.datasource.username=postgres", "--spring.datasource.password=postgres",
                "--nivara.security.jwt.secret=" + UUID.randomUUID() + UUID.randomUUID(),
                "--nivara.assistant.llm.provider=" + (live ? "openrouter" : "placeholder"),
                "--nivara.assistant.speech.provider=" + (live ? "sarvam" : "none"),
                "--nivara.reminders.scheduler.delay=PT5S", "--nivara.reminders.nudge-interval=PT30S"});
    }
}
