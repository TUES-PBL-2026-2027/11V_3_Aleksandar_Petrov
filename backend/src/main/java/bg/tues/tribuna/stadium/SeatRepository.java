package bg.tues.tribuna.stadium;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    @Query("SELECT s FROM Seat s JOIN FETCH s.block b JOIN FETCH b.sector sector WHERE sector.id IN :sectorIds ORDER BY s.id")
    List<Seat> findBySectorIdIn(@Param("sectorIds") Collection<Long> sectorIds);
}
