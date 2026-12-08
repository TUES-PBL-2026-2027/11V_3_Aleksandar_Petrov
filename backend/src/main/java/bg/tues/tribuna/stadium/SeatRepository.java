package bg.tues.tribuna.stadium;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    List<Seat> findBySectorIdIn(Collection<Long> sectorIds);
}
