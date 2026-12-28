package bg.tues.tribuna.stadium;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BlockRepository extends JpaRepository<Block, Long> {

    // ids follow the upload order
    @Query("SELECT b FROM Block b JOIN FETCH b.sector s WHERE s.stadium.id = :stadiumId ORDER BY s.id, b.id")
    List<Block> findByStadiumId(@Param("stadiumId") Long stadiumId);
}
