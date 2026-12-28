package bg.tues.tribuna.stadium;

import org.springframework.data.jpa.repository.Query;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SectorRepository extends JpaRepository<Sector, Long> {

    List<Sector> findByStadiumIdOrderById(Long stadiumId);

    @Query("SELECT s.stadium.id AS stadiumId, COUNT(s) AS sectors FROM Sector s GROUP BY s.stadium.id")
    List<SectorCount> countByStadium();

    interface SectorCount {
        Long getStadiumId();

        int getSectors();
    }
}
