package bg.tues.tribuna.auth;

import java.time.Instant;

public record UserProfileResponse(
        Long id,
        String email,
        String fullName,
        UserRole role,
        Long clubId,
        Instant createdAt
) {

    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.getClub() == null ? null : user.getClub().getId(),
                user.getCreatedAt()
        );
    }
}
