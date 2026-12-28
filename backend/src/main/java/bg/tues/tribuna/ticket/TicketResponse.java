package bg.tues.tribuna.ticket;

import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.stadium.Seat;

import java.math.BigDecimal;
import java.time.Instant;

public record TicketResponse(
        Long id,
        Long orderId,
        Long matchId,
        Long matchSeatId,
        String sectorCode,
        String blockCode,
        int rowNum,
        int seatNum,
        BigDecimal price,
        String qrCode,
        boolean checkedIn,
        Instant checkedInAt,
        Instant issuedAt
) {
    public static TicketResponse from(Ticket ticket) {
        MatchSeat matchSeat = ticket.getMatchSeat();
        Seat seat = matchSeat.getSeat();
        return new TicketResponse(
                ticket.getId(),
                ticket.getOrder().getId(),
                matchSeat.getMatch().getId(),
                matchSeat.getId(),
                seat.getBlock().getSector().getCode(),
                seat.getBlock().getCode(),
                seat.getRowNum(),
                seat.getSeatNum(),
                matchSeat.getPrice(),
                ticket.getQrCode(),
                ticket.isCheckedIn(),
                ticket.getCheckedInAt(),
                ticket.getIssuedAt()
        );
    }
}
