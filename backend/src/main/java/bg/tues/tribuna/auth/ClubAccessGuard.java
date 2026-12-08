package bg.tues.tribuna.auth;

import bg.tues.tribuna.common.ForbiddenException;
import org.springframework.stereotype.Component;

@Component
public class ClubAccessGuard {

    private final UserRepository userRepository;

    public ClubAccessGuard(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public void requireClubAccess(AuthenticatedUser actor, Long clubId) {
        // read fresh: the role in the token may be stale
        User user = userRepository.findById(actor.id())
                .orElseThrow(() -> new ForbiddenException("Access denied"));
        boolean allowed = user.getRole() == UserRole.ADMIN
                || user.getRole() == UserRole.ORGANIZER
                && user.getClub() != null
                && user.getClub().getId().equals(clubId);
        if (!allowed) {
            throw new ForbiddenException("You do not manage club: " + clubId);
        }
    }
}
