package bg.tues.tribuna.auth;

import bg.tues.tribuna.common.UnauthorizedException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Instant;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public class JwtTokenServiceTest {

    private static final String SECRET = "unit-test-secret-of-at-least-32-characters";
    private static final Base64.Encoder BASE64 = Base64.getUrlEncoder().withoutPadding();

    private final JwtTokenService service = new JwtTokenService(new ObjectMapper(), SECRET, 60);

    public static String claims(long userId, long expiresInSeconds) {
        return "{\"sub\":\"%d\",\"email\":\"a@tribuna.bg\",\"role\":\"FAN\",\"exp\":%d}"
                .formatted(userId, Instant.now().getEpochSecond() + expiresInSeconds);
    }

    public static String signed(String algorithm, String payload, String secret) {
        String input = encode("{\"alg\":\"%s\"}".formatted(algorithm)) + "." + encode(payload);
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return input + "." + BASE64.encodeToString(mac.doFinal(input.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static String encode(String json) {
        return BASE64.encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void aValidTokenIsAccepted() {
        assertThat(service.parseToken(signed("HS256", claims(7, 60), SECRET)).id()).isEqualTo(7);
    }

    @Test
    void expiredTokenIsRejected() {
        assertRejected(signed("HS256", claims(7, -1), SECRET));
    }

    @Test
    void changedPayloadIsRejected() {
        String[] parts = signed("HS256", claims(7, 60), SECRET).split("\\.");

        assertRejected(parts[0] + "." + encode(claims(8, 60)) + "." + parts[2]);
    }

    @Test
    void signatureFromAnotherKeyIsRejected() {
        assertRejected(signed("HS256", claims(7, 60), SECRET + "x"));
    }

    @Test
    void otherAlgorithmIsRejected() {
        assertRejected(signed("none", claims(7, 60), SECRET));
    }

    @Test
    void malformedTokensAreRejected() {
        for (String token : new String[]{"", "junk", "a.b", "a.b.c.d", "a.b.!!!", signed("HS256", "not json", SECRET)}) {
            assertRejected(token);
        }
    }

    private void assertRejected(String token) {
        assertThatThrownBy(() -> service.parseToken(token)).isInstanceOf(UnauthorizedException.class);
    }
}
