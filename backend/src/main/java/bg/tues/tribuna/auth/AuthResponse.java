package bg.tues.tribuna.auth;

public record AuthResponse(
        String token,
        Long userId,
        String email,
        String fullName,
        UserRole role
) {
}
