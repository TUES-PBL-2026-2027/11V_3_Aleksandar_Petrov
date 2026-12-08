package bg.tues.tribuna.auth;

public record AuthenticatedUser(
        Long id,
        String email,
        UserRole role
) {
}
