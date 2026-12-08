package bg.tues.tribuna.auth;

import bg.tues.tribuna.common.UnauthorizedException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtTokenService {

    private static final int MIN_SECRET_LENGTH = 32;
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String JWT_ALGORITHM = "HS256";
    private static final int EXPECTED_PARTS = 3;

    private final ObjectMapper objectMapper;
    private final byte[] secretBytes;
    private final long expirationSeconds;
    private final Base64.Encoder urlEncoder = Base64.getUrlEncoder().withoutPadding();
    private final Base64.Decoder urlDecoder = Base64.getUrlDecoder();

    public JwtTokenService(
            ObjectMapper objectMapper,
            @Value("${tribuna.jwt.secret}") String secret,
            @Value("${tribuna.jwt.expiration-seconds:86400}") long expirationSeconds
    ) {
        if (secret == null || secret.isBlank() || secret.length() < MIN_SECRET_LENGTH) {
            throw new IllegalArgumentException(
                    "JWT secret must be configured and at least " + MIN_SECRET_LENGTH + " characters long"
            );
        }
        if (expirationSeconds <= 0) {
            throw new IllegalArgumentException("JWT expiration seconds must be positive");
        }
        this.objectMapper = objectMapper;
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(User user) {
        long nowSeconds = Instant.now().getEpochSecond();
        Map<String, Object> header = new LinkedHashMap<>();
        header.put("alg", JWT_ALGORITHM);
        header.put("typ", "JWT");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", String.valueOf(user.getId()));
        payload.put("email", user.getEmail());
        payload.put("role", user.getRole().name());
        payload.put("iat", nowSeconds);
        payload.put("exp", nowSeconds + expirationSeconds);

        String headerEncoded = encodeJson(header);
        String payloadEncoded = encodeJson(payload);
        String signingInput = headerEncoded + "." + payloadEncoded;
        String signatureEncoded = urlEncoder.encodeToString(sign(signingInput));
        return signingInput + "." + signatureEncoded;
    }

    public AuthenticatedUser parseToken(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Missing authentication token");
        }
        String[] parts = token.split("\\.");
        if (parts.length != EXPECTED_PARTS) {
            throw new UnauthorizedException("Malformed authentication token");
        }

        verifySignature(parts[0] + "." + parts[1], parts[2]);
        return extractUser(validateHeaderAndExpiry(parts[0], parts[1]));
    }

    private void verifySignature(String signingInput, String encodedSignature) {
        byte[] expectedSignature = sign(signingInput);
        byte[] actualSignature;
        try {
            actualSignature = urlDecoder.decode(encodedSignature);
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid authentication token signature encoding");
        }
        if (!MessageDigest.isEqual(expectedSignature, actualSignature)) {
            throw new UnauthorizedException("Invalid authentication token signature");
        }
    }

    /** Returns the payload of a token with a supported header that has not expired. */
    private JsonNode validateHeaderAndExpiry(String encodedHeader, String encodedPayload) {
        JsonNode header = decodeJson(encodedHeader);
        if (!JWT_ALGORITHM.equals(header.path("alg").asText())) {
            throw new UnauthorizedException("Unsupported authentication token algorithm");
        }
        JsonNode payload = decodeJson(encodedPayload);
        long expiresAt = payload.path("exp").asLong(0L);
        if (expiresAt <= Instant.now().getEpochSecond()) {
            throw new UnauthorizedException("Authentication token has expired");
        }
        return payload;
    }

    private AuthenticatedUser extractUser(JsonNode payload) {
        try {
            Long userId = Long.parseLong(payload.path("sub").asText());
            String email = payload.path("email").asText();
            if (email == null || email.isBlank()) {
                throw new UnauthorizedException("Invalid authentication token subject");
            }
            UserRole role = UserRole.valueOf(payload.path("role").asText());
            return new AuthenticatedUser(userId, email, role);
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid authentication token claims");
        }
    }

    private String encodeJson(Map<String, Object> value) {
        try {
            byte[] json = objectMapper.writeValueAsBytes(value);
            return urlEncoder.encodeToString(json);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to encode JWT segment", ex);
        }
    }

    private JsonNode decodeJson(String encoded) {
        try {
            byte[] bytes = urlDecoder.decode(encoded);
            return objectMapper.readTree(bytes);
        } catch (IllegalArgumentException | IOException ex) {
            throw new UnauthorizedException("Malformed authentication token payload");
        }
    }

    private byte[] sign(String signingInput) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            return mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Failed to sign JWT token", ex);
        }
    }
}
