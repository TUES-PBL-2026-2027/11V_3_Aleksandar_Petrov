package bg.tues.tribuna.ticket;

import bg.tues.tribuna.common.Ids;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Base64;

@Component
public class QrCodeGenerator {

    private static final int RANDOM_BYTES = 18;
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private final SecureRandom secureRandom = new SecureRandom();

    public String generate(Long matchId) {
        Ids.requirePositive(matchId, "matchId");
        byte[] bytes = new byte[RANDOM_BYTES];
        secureRandom.nextBytes(bytes);
        return "TRB-" + matchId + "-" + ENCODER.encodeToString(bytes);
    }
}
