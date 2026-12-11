package bg.tues.tribuna;

import bg.tues.tribuna.auth.JwtTokenServiceTest;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

// a real server, because MockMvc skips the servlet error dispatch
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class HttpErrorStatusIntegrationTest extends IntegrationTestSupport {

    private static final String MALFORMED = "{bad";

    @LocalServerPort
    private int port;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Value("${tribuna.jwt.secret}")
    private String secret;

    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void malformedJsonWithValidTokenIsBadRequest() throws Exception {
        HttpRequest request = request("/api/matches/1/holds")
                .header("Authorization", bearer(newFan()))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(MALFORMED))
                .build();

        assertThat(statusOf(request)).isEqualTo(400);
    }

    @Test
    void malformedLoginIsBadRequest() throws Exception {
        HttpRequest request = request("/api/auth/login")
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(MALFORMED))
                .build();

        assertThat(statusOf(request)).isEqualTo(400);
    }

    @Test
    void protectedRouteWithoutTokenIsUnauthorized() throws Exception {
        assertThat(statusOf(request("/api/orders/me").build())).isEqualTo(401);
    }

    @Test
    void badTokensOnlyBlockProtectedRoutes() throws Exception {
        User fan = userRepository.save(new User(unique() + "@tribuna.bg", passwordEncoder.encode(PASSWORD),
                "Login Fan", UserRole.FAN, null));
        String expired = JwtTokenServiceTest.signed("HS256", JwtTokenServiceTest.claims(fan.getId(), -60), secret);

        for (String token : new String[]{expired, "junk"}) {
            assertThat(statusOf(request("/api/clubs").header("Authorization", "Bearer " + token).build()))
                    .isEqualTo(200);
            HttpRequest login = request("/api/auth/login")
                    .header("Authorization", "Bearer " + token)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"email":"%s","password":"%s"}
                            """.formatted(fan.getEmail(), PASSWORD)))
                    .build();
            assertThat(statusOf(login)).isEqualTo(200);
            assertThat(statusOf(request("/api/orders/me").header("Authorization", "Bearer " + token).build()))
                    .isEqualTo(401);
        }
    }

    @Test
    void healthProbesAreOpen() throws Exception {
        assertThat(statusOf(request("/actuator/health/liveness").build())).isEqualTo(200);
        assertThat(statusOf(request("/actuator/health/readiness").build())).isEqualTo(200);
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
    }

    private int statusOf(HttpRequest request) throws IOException, InterruptedException {
        return client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
    }
}
