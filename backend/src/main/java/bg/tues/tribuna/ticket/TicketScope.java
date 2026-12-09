package bg.tues.tribuna.ticket;

/** What check-in needs to know before it locks the match. */
public record TicketScope(Long matchId, Long homeClubId) {
}
