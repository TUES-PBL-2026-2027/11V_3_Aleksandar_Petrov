package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.ResourceNotFoundException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import jakarta.validation.Valid;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

@Service
@Validated
public class StadiumService {

    private final StadiumRepository stadiumRepository;
    private final SectorRepository sectorRepository;
    private final BlockRepository blockRepository;
    private final SeatRepository seatRepository;
    private final ClubRepository clubRepository;
    private final StadiumFactory stadiumFactory;
    private final ObjectMapper objectMapper;

    public StadiumService(
            StadiumRepository stadiumRepository,
            SectorRepository sectorRepository,
            BlockRepository blockRepository,
            SeatRepository seatRepository,
            ClubRepository clubRepository,
            StadiumFactory stadiumFactory,
            ObjectMapper objectMapper
    ) {
        this.stadiumRepository = stadiumRepository;
        this.sectorRepository = sectorRepository;
        this.blockRepository = blockRepository;
        this.seatRepository = seatRepository;
        this.clubRepository = clubRepository;
        this.stadiumFactory = stadiumFactory;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public StadiumSummaryResponse upload(@Valid StadiumUploadRequest request) {
        Club club = clubRepository.findById(request.clubId())
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + request.clubId()));
        if (stadiumRepository.existsBySlug(request.slug())) {
            throw new ConflictException("Stadium slug already taken: " + request.slug());
        }
        String rawLayoutJson = serializeLayout(request);
        StadiumAggregate aggregate = stadiumFactory.build(club, request, rawLayoutJson);

        Stadium savedStadium = stadiumRepository.save(aggregate.stadium());
        sectorRepository.saveAll(aggregate.sectors());
        blockRepository.saveAll(aggregate.blocks());
        seatRepository.saveAll(aggregate.seats());

        return toSummary(savedStadium, aggregate.sectors().size());
    }

    @Transactional(readOnly = true)
    public List<StadiumSummaryResponse> getAll() {
        Map<Long, Integer> sectorCounts = sectorRepository.countByStadium().stream()
                .collect(Collectors.toMap(SectorRepository.SectorCount::getStadiumId, SectorRepository.SectorCount::getSectors));
        return stadiumRepository.findAll().stream()
                .map(stadium -> toSummary(stadium, sectorCounts.getOrDefault(stadium.getId(), 0)))
                .toList();
    }

    @Transactional(readOnly = true)
    public StadiumSummaryResponse getById(Long id) {
        Stadium stadium = stadiumRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stadium not found: " + id));
        int sectorCount = sectorRepository.findByStadiumIdOrderById(stadium.getId()).size();
        return toSummary(stadium, sectorCount);
    }

    @Transactional(readOnly = true)
    public List<SectorResponse> getSectors(Long stadiumId) {
        if (!stadiumRepository.existsById(stadiumId)) {
            throw new ResourceNotFoundException("Stadium not found: " + stadiumId);
        }
        Map<Long, List<Block>> blocks = blockRepository.findByStadiumId(stadiumId).stream()
                .collect(Collectors.groupingBy(block -> block.getSector().getId()));
        return sectorRepository.findByStadiumIdOrderById(stadiumId).stream()
                .map(sector -> SectorResponse.from(sector, blocks.getOrDefault(sector.getId(), List.of())))
                .toList();
    }

    private StadiumSummaryResponse toSummary(Stadium stadium, int sectorCount) {
        return new StadiumSummaryResponse(
                stadium.getId(),
                stadium.getClub().getId(),
                stadium.getClub().getSlug(),
                stadium.getSlug(),
                stadium.getName(),
                stadium.getCity(),
                stadium.getCapacity(),
                sectorCount
        );
    }

    private String serializeLayout(StadiumUploadRequest request) {
        try {
            return objectMapper.writeValueAsString(request);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize stadium layout JSON", ex);
        }
    }
}
