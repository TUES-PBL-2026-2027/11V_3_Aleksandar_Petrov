package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.common.ResourceNotFoundException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StadiumService {

    private final StadiumRepository stadiumRepository;
    private final SectorRepository sectorRepository;
    private final SeatRepository seatRepository;
    private final ClubRepository clubRepository;
    private final StadiumFactory stadiumFactory;
    private final ObjectMapper objectMapper;

    public StadiumService(
            StadiumRepository stadiumRepository,
            SectorRepository sectorRepository,
            SeatRepository seatRepository,
            ClubRepository clubRepository,
            StadiumFactory stadiumFactory,
            ObjectMapper objectMapper
    ) {
        this.stadiumRepository = stadiumRepository;
        this.sectorRepository = sectorRepository;
        this.seatRepository = seatRepository;
        this.clubRepository = clubRepository;
        this.stadiumFactory = stadiumFactory;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public StadiumSummaryResponse upload(StadiumUploadRequest request) {
        Club club = clubRepository.findById(request.clubId())
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + request.clubId()));
        String rawLayoutJson = serializeLayout(request);
        StadiumAggregate aggregate = stadiumFactory.build(club, request, rawLayoutJson);

        Stadium savedStadium = stadiumRepository.save(aggregate.stadium());
        sectorRepository.saveAll(aggregate.sectors());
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
        int sectorCount = sectorRepository.findByStadiumId(stadium.getId()).size();
        return toSummary(stadium, sectorCount);
    }

    @Transactional(readOnly = true)
    public List<SectorResponse> getSectors(Long stadiumId) {
        if (!stadiumRepository.existsById(stadiumId)) {
            throw new ResourceNotFoundException("Stadium not found: " + stadiumId);
        }
        return sectorRepository.findByStadiumId(stadiumId).stream()
                .map(SectorResponse::from)
                .toList();
    }

    private StadiumSummaryResponse toSummary(Stadium stadium, int sectorCount) {
        return new StadiumSummaryResponse(
                stadium.getId(),
                stadium.getClub().getId(),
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
