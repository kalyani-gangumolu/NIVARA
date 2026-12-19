package com.sih.nivara;

import com.sih.nivara.security.JwtProperties;
import com.sih.nivara.service.ReminderScheduler;
import com.sih.nivara.service.ReminderService;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.SpringApplication;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;
import java.net.URI;
import java.net.http.*;
import java.nio.file.*;
import java.security.KeyStore;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

/** Isolated rehearsal. Never connects to a configured database or changes the machine trust store. */
class DeploymentSmokeTest {
    @Test
    void secretsMustBePresentAndLongEnough() {
        for (String value : new String[]{"", "short", "${JWT_SECRET}"})
            assertThrows(IllegalArgumentException.class, () -> new JwtProperties(value, Duration.ofHours(1)));
    }

    @Test
    void httpsOriginChecksSingleSchedulerAndColdRestore(@TempDir Path dir) throws Exception {
        String password = UUID.randomUUID().toString();
        Path keys = dir.resolve("temporary.p12");
        var keytool = Path.of(System.getProperty("java.home"), "bin",
                System.getProperty("os.name").startsWith("Windows") ? "keytool.exe" : "keytool");
        var generate = new ProcessBuilder(keytool.toString(), "-genkeypair", "-alias", "demo", "-keyalg", "RSA",
                "-keysize", "2048", "-dname", "CN=localhost", "-ext", "SAN=IP:127.0.0.1,DNS:localhost",
                "-validity", "1", "-storetype", "PKCS12", "-keystore", keys.toString(),
                "-storepass", password, "-noprompt").redirectErrorStream(true).start();
        assertTrue(generate.waitFor(30, TimeUnit.SECONDS));
        assertEquals(0, generate.exitValue(), () -> "Temporary test certificate generation failed");
        var store = KeyStore.getInstance("PKCS12");
        try (var input = Files.newInputStream(keys)) { store.load(input, password.toCharArray()); }
        var trust = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        trust.init(store);
        var tls = SSLContext.getInstance("TLS");
        tls.init(null, trust.getTrustManagers(), null);
        Path data = dir.resolve("original");
        String origin = "https://care.example.invalid";
        int migrations;
        try (var pg = EmbeddedPostgres.builder().setDataDirectory(data).setCleanDataDirectory(false).start();
             var context = SpringApplication.run(NivaraBackendApplication.class,
                     "--server.address=127.0.0.1", "--server.port=0", "--server.ssl.enabled=true",
                     "--server.ssl.key-store=" + keys.toUri(), "--server.ssl.key-store-type=PKCS12",
                     "--server.ssl.key-store-password=" + password, "--nivara.cors.allowed-origins=" + origin,
                     "--spring.datasource.url=" + pg.getJdbcUrl("postgres","postgres"),
                     "--spring.datasource.username=postgres", "--spring.datasource.password=postgres",
                     "--nivara.security.jwt.secret=" + UUID.randomUUID() + UUID.randomUUID(),
                     "--nivara.assistant.llm.provider=placeholder", "--nivara.assistant.speech.provider=none",
                     "--PUSH_ENABLED=false", "--nivara.reminders.scheduler.enabled=false");
             var client = HttpClient.newBuilder().sslContext(tls).connectTimeout(Duration.ofSeconds(10)).build()) {
            String base = "https://127.0.0.1:" + context.getEnvironment().getRequiredProperty("local.server.port");
            var health = client.send(HttpRequest.newBuilder(URI.create(base + "/api/health")).build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, health.statusCode());
            assertTrue(health.sslSession().isPresent());
            for (String site : new String[]{origin, "https://unknown.example.invalid"}) {
                var request = HttpRequest.newBuilder(URI.create(base + "/api/me/patient"))
                        .method("OPTIONS", HttpRequest.BodyPublishers.noBody()).header("Origin",site)
                        .header("Access-Control-Request-Method","GET").build();
                var reply = client.send(request, HttpResponse.BodyHandlers.discarding());
                assertEquals(site.equals(origin) ? 200 : 403, reply.statusCode());
            }
            var register = HttpRequest.newBuilder(URI.create(base + "/api/auth/register"))
                    .header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString("""
                    {"fullName":"Recovery Demo","email":"restore@demo.invalid","password":"Recovery-demo-123"}
                    """)).build();
            assertEquals(201,client.send(register,HttpResponse.BodyHandlers.discarding()).statusCode());
            var db = context.getBean(JdbcTemplate.class);
            migrations = db.queryForObject("select count(*) from flyway_schema_history where success",Integer.class);
            try (var first = db.getDataSource().getConnection()) {
                first.setAutoCommit(false);
                try (var stmt = first.createStatement()) {
                    stmt.execute("select pg_advisory_xact_lock(81734,1)");
                    // A contending scheduler must exit without invoking the service.
                    var service = org.mockito.Mockito.mock(ReminderService.class);
                    new ReminderScheduler(service, db.getDataSource()).run();
                    org.mockito.Mockito.verifyNoInteractions(service);
                    first.rollback();
                    new ReminderScheduler(service, db.getDataSource()).run();
                    org.mockito.Mockito.verify(service).patientsWithLiveReminders();
                }
            }
        }

        // Physical copy only after a clean shutdown. The restored cluster has its own port and data directory.
        Path restored = dir.resolve("restored");
        try (var files = Files.walk(data)) {
            for (Path file : files.toList()) {
                var target = restored.resolve(data.relativize(file));
                Files.copy(file, target, StandardCopyOption.COPY_ATTRIBUTES);
            }
        }
        try (var pg = EmbeddedPostgres.builder().setDataDirectory(restored).setCleanDataDirectory(false).start()) {
            var db = new JdbcTemplate(pg.getPostgresDatabase());
            assertEquals(migrations, db.queryForObject("select count(*) from flyway_schema_history where success",Integer.class));
            assertEquals(1, db.queryForObject("select count(*) from app_users where email='restore@demo.invalid'",Integer.class));
            assertEquals(14, db.queryForObject("select count(*) from games",Integer.class));
        }
    }
}
