package bg.tues.tribuna.match;

import bg.tues.tribuna.auth.User;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

public interface MatchSeatRepository extends JpaRepository<MatchSeat, Long> {

    @Query("""
        SELECT ms FROM MatchSeat ms
        JOIN FETCH ms.seat s
        JOIN FETCH s.block b
        JOIN FETCH b.sector
        WHERE ms.match.id = :matchId
        ORDER BY ms.id
        """)
    List<MatchSeat> findByMatchId(@Param("matchId") Long matchId);

    @Query("""
        SELECT new bg.tues.tribuna.match.SectorStatusTotals(
            sector.code, sector.name, ms.status, COUNT(ms))
        FROM MatchSeat ms
        JOIN ms.seat s
        JOIN s.block b
        JOIN b.sector sector
        WHERE ms.match.id = :matchId
        GROUP BY sector.code, sector.name, ms.status
        """)
    List<SectorStatusTotals> sumBySectorAndStatus(@Param("matchId") Long matchId);

    @Query("""
        SELECT new bg.tues.tribuna.match.TakenSeat(b.code, s.rowNum, s.seatNum)
        FROM MatchSeat ms
        JOIN ms.seat s
        JOIN s.block b
        WHERE ms.match.id = :matchId
          AND (ms.status = bg.tues.tribuna.match.SeatStatus.SOLD
               OR (ms.status = bg.tues.tribuna.match.SeatStatus.HELD AND ms.holdExpiresAt > :now))
        ORDER BY b.id, s.rowNum, s.seatNum
        """)
    List<TakenSeat> findTakenSeats(@Param("matchId") Long matchId, @Param("now") Instant now);

    @Query("SELECT ms FROM MatchSeat ms JOIN FETCH ms.seat s JOIN FETCH s.block WHERE ms.id IN :ids ORDER BY ms.id")
    List<MatchSeat> findWithSeatByIdIn(@Param("ids") List<Long> ids);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE MatchSeat ms
        SET ms.price = :price
        WHERE ms.match.id = :matchId
          AND ms.seat.id IN (:seatIds)
          AND ms.status <> bg.tues.tribuna.match.SeatStatus.SOLD
        """)
    int updateUnsoldSeatPrices(
            @Param("matchId") Long matchId,
            @Param("seatIds") List<Long> seatIds,
            @Param("price") BigDecimal price
    );

    @Modifying(flushAutomatically = true)
    @Query("""
        UPDATE MatchSeat ms
        SET ms.status = bg.tues.tribuna.match.SeatStatus.SOLD,
            ms.heldByUser = :user
        WHERE ms.match.id = :matchId
          AND ms.seat.id IN (:seatIds)
          AND ms.status = bg.tues.tribuna.match.SeatStatus.FREE
        """)
    int markSold(@Param("matchId") Long matchId, @Param("seatIds") List<Long> seatIds, @Param("user") User user);

    long countByMatchIdAndHeldByUserIdAndStatusAndHoldExpiresAtAfter(
            Long matchId,
            Long userId,
            SeatStatus status,
            Instant now
    );

    // lock timeout -2 is SKIP LOCKED: a row somebody is taking over right now is left to them
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))
    @Query("""
        SELECT ms FROM MatchSeat ms
        WHERE ms.status = bg.tues.tribuna.match.SeatStatus.HELD
          AND ms.holdExpiresAt <= :now
        ORDER BY ms.id
        """)
    List<MatchSeat> lockExpiredHolds(@Param("now") Instant now, Limit limit);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE MatchSeat ms
        SET ms.status = bg.tues.tribuna.match.SeatStatus.HELD,
            ms.heldByUser = :user,
            ms.holdExpiresAt = :expiresAt,
            ms.holdPrice = ms.price
        WHERE ms.id = :matchSeatId
          AND ms.match.id = :matchId
          AND (ms.status = bg.tues.tribuna.match.SeatStatus.FREE
               OR (ms.status = bg.tues.tribuna.match.SeatStatus.HELD AND ms.holdExpiresAt <= :now))
        """)
    int acquireHold(
            @Param("matchId") Long matchId,
            @Param("matchSeatId") Long matchSeatId,
            @Param("user") User user,
            @Param("expiresAt") Instant expiresAt,
            @Param("now") Instant now
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE MatchSeat ms
        SET ms.status = bg.tues.tribuna.match.SeatStatus.FREE,
            ms.heldByUser = null,
            ms.holdExpiresAt = null,
            ms.holdPrice = null
        WHERE ms.id = :matchSeatId
          AND ms.match.id = :matchId
          AND ms.status = bg.tues.tribuna.match.SeatStatus.HELD
          AND ms.heldByUser.id = :userId
        """)
    int releaseHold(
            @Param("matchId") Long matchId,
            @Param("matchSeatId") Long matchSeatId,
            @Param("userId") Long userId
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE MatchSeat ms
        SET ms.status = bg.tues.tribuna.match.SeatStatus.FREE,
            ms.heldByUser = null,
            ms.holdExpiresAt = null,
            ms.holdPrice = null
        WHERE ms.id IN (:matchSeatIds)
        """)
    int releaseLockedHolds(@Param("matchSeatIds") List<Long> matchSeatIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE MatchSeat ms
        SET ms.status = bg.tues.tribuna.match.SeatStatus.SOLD,
            ms.holdExpiresAt = null,
            ms.price = ms.holdPrice,
            ms.holdPrice = null
        WHERE ms.id = :matchSeatId
          AND ms.match.id = :matchId
          AND ms.status = bg.tues.tribuna.match.SeatStatus.HELD
          AND ms.heldByUser.id = :userId
          AND ms.holdExpiresAt > :now
        """)
    int markSoldIfHeldBy(
            @Param("matchId") Long matchId,
            @Param("matchSeatId") Long matchSeatId,
            @Param("userId") Long userId,
            @Param("now") Instant now
    );
}
