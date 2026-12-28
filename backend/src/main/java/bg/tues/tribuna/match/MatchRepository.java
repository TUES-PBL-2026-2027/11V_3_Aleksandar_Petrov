package bg.tues.tribuna.match;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MatchRepository extends JpaRepository<Match, Long> {

    @Override
    @EntityGraph(attributePaths = {"stadium", "homeClub", "awayClub"})
    List<Match> findAll();

    @EntityGraph(attributePaths = {"stadium", "homeClub", "awayClub"})
    Optional<Match> findWithDetailsById(Long id);

    @Lock(LockModeType.PESSIMISTIC_READ)
    @Query("SELECT m FROM Match m WHERE m.id = :id")
    Optional<Match> findByIdForShare(@Param("id") Long id);

    @EntityGraph(attributePaths = {"stadium", "homeClub", "awayClub"})
    Optional<Match> findFirstByStadiumSlugAndStatusAndKickoffAtAfterOrderByKickoffAt(
            String slug, MatchStatus status, Instant now);

    boolean existsByStadiumIdAndSlotKickoffAt(Long stadiumId, Instant slotKickoffAt);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Match m WHERE m.id = :id")
    Optional<Match> findByIdForUpdate(@Param("id") Long id);
}
