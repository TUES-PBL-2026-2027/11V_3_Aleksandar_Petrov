package bg.tues.tribuna.ticket;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.ClubAccessGuard;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.Ids;
import bg.tues.tribuna.common.ResourceNotFoundException;
import bg.tues.tribuna.match.Match;
import bg.tues.tribuna.match.MatchRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final MatchRepository matchRepository;
    private final ClubAccessGuard clubAccessGuard;
    private final Clock clock;

    public TicketService(
            TicketRepository ticketRepository,
            MatchRepository matchRepository,
            ClubAccessGuard clubAccessGuard,
            Clock clock
    ) {
        this.ticketRepository = ticketRepository;
        this.matchRepository = matchRepository;
        this.clubAccessGuard = clubAccessGuard;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> getUserTickets(Long userId) {
        Ids.requirePositive(userId, "userId");
        return ticketRepository.findByOrderUserIdOrderByIssuedAtDesc(userId).stream()
                .map(TicketResponse::from)
                .toList();
    }

    @Transactional
    public TicketResponse checkIn(String qrCode, AuthenticatedUser actor) {
        if (qrCode == null || qrCode.isBlank()) {
            throw new DomainException("QR code must not be blank");
        }
        String code = qrCode.trim();
        TicketScope scope = ticketRepository.findScopeByQrCode(code).orElseThrow(TicketService::ticketNotFound);
        clubAccessGuard.requireClubAccess(actor, scope.homeClubId());
        requireMatchNotOver(scope.matchId());
        // conditional update: parallel scans of one ticket can't both pass
        if (ticketRepository.markCheckedIn(code, clock.instant()) == 0) {
            throw new ConflictException("Ticket already checked in");
        }
        return TicketResponse.from(ticketRepository.findByQrCode(code).orElseThrow(TicketService::ticketNotFound));
    }

    // the share lock holds off a cancel or finish until the check-in commits
    private void requireMatchNotOver(Long matchId) {
        Match match = matchRepository.findByIdForShare(matchId)
                .orElseThrow(() -> ResourceNotFoundException.matchNotFound(matchId));
        if (match.getStatus().isFinal()) {
            throw new ConflictException("Match is over, check-in is closed");
        }
    }

    private static ResourceNotFoundException ticketNotFound() {
        return new ResourceNotFoundException("Ticket not found");
    }
}
