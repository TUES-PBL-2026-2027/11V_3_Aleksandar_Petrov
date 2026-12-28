package bg.tues.tribuna.stadium;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StadiumRepository extends JpaRepository<Stadium, Long> {

    @Override
    @EntityGraph(attributePaths = "club")
    List<Stadium> findAll();

    boolean existsBySlug(String slug);
}
