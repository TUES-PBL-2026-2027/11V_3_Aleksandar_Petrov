package bg.tues.tribuna.club;

import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.ResourceNotFoundException;
import java.util.List;
import jakarta.validation.Valid;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

@Service
@Validated
public class ClubService {

    private final ClubRepository clubRepository;

    public ClubService(ClubRepository clubRepository) {
        this.clubRepository = clubRepository;
    }

    @Transactional
    public ClubResponse create(@Valid CreateClubRequest request) {
        String trimmedName = request.name().trim();
        if (clubRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new ConflictException("Club already exists: " + trimmedName);
        }
        if (clubRepository.existsBySlug(request.slug())) {
            throw new ConflictException("Club slug already taken: " + request.slug());
        }
        String logoUrl = request.logoUrl() == null || request.logoUrl().isBlank()
                ? null
                : request.logoUrl().trim();
        Club club = new Club(request.slug(), trimmedName, request.city().trim(), request.league(), logoUrl);
        return ClubResponse.from(clubRepository.save(club));
    }

    @Transactional(readOnly = true)
    public List<ClubResponse> getAll() {
        return clubRepository.findAll().stream()
                .map(ClubResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClubResponse getById(Long id) {
        Club club = clubRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + id));
        return ClubResponse.from(club);
    }
}
