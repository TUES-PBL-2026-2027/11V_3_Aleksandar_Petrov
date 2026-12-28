package bg.tues.tribuna.ticket;

import bg.tues.tribuna.order.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    // everything TicketResponse.from reads, in one statement
    String SELECT_WITH_DETAILS = """
            SELECT t FROM Ticket t
            JOIN FETCH t.order
            JOIN FETCH t.matchSeat ms
            JOIN FETCH ms.match
            JOIN FETCH ms.seat s
            JOIN FETCH s.block b
            JOIN FETCH b.sector
            """;

    @Query(SELECT_WITH_DETAILS + "WHERE t.qrCode = :qrCode")
    Optional<Ticket> findByQrCode(@Param("qrCode") String qrCode);

    // projection on purpose: loading the match here would leave a stale copy behind the later lock
    @Query("""
            SELECT new bg.tues.tribuna.ticket.TicketScope(m.id, m.homeClub.id)
            FROM Ticket t JOIN t.matchSeat ms JOIN ms.match m
            WHERE t.qrCode = :qrCode
            """)
    Optional<TicketScope> findScopeByQrCode(@Param("qrCode") String qrCode);

    @Query(SELECT_WITH_DETAILS + "WHERE t.order.user.id = :userId ORDER BY t.issuedAt DESC")
    List<Ticket> findByOrderUserIdOrderByIssuedAtDesc(@Param("userId") Long userId);

    @Query(SELECT_WITH_DETAILS + "WHERE t.order.id IN :orderIds ORDER BY t.id")
    List<Ticket> findByOrderIdIn(@Param("orderIds") Collection<Long> orderIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Ticket t SET t.checkedIn = true, t.checkedInAt = :now
            WHERE t.qrCode = :qrCode AND t.checkedIn = false
            """)
    int markCheckedIn(@Param("qrCode") String qrCode, @Param("now") Instant now);

    long countByMatchSeatMatchIdAndCheckedInTrue(Long matchId);

    long countByOrderStatus(OrderStatus status);

    // a seat sold without a ticket is demo data and earned nothing
    @Query("""
            SELECT new bg.tues.tribuna.ticket.SectorRevenue(sector.code, SUM(ms.price))
            FROM Ticket t
            JOIN t.matchSeat ms
            JOIN ms.seat s
            JOIN s.block b
            JOIN b.sector sector
            WHERE ms.match.id = :matchId AND t.order.status = :status
            GROUP BY sector.code
            """)
    List<SectorRevenue> sumBySector(@Param("matchId") Long matchId, @Param("status") OrderStatus status);
}
