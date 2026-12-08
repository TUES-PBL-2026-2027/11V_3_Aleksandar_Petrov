package bg.tues.tribuna.match;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PriceZoneRepository extends JpaRepository<PriceZone, Long> {

    List<PriceZone> findByMatchId(Long matchId);
}
