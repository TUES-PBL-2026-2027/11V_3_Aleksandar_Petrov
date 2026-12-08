package bg.tues.tribuna.match;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.ClubAccessGuard;
import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.Money;
import bg.tues.tribuna.common.ResourceNotFoundException;
import bg.tues.tribuna.match.pricing.PricingStrategyResolver;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.SeatRepository;
import bg.tues.tribuna.stadium.Sector;
import bg.tues.tribuna.stadium.SectorRepository;
import bg.tues.tribuna.stadium.Stadium;
import bg.tues.tribuna.stadium.StadiumRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MatchService {

    // PostgreSQL allows at most 65535 bind parameters per statement
    private static final int SEAT_UPDATE_CHUNK_SIZE = 10_000;

    private final MatchRepository matchRepository;
    private final PriceZoneRepository priceZoneRepository;
    private final MatchSeatRepository matchSeatRepository;
    private final StadiumRepository stadiumRepository;
    private final SectorRepository sectorRepository;
    private final SeatRepository seatRepository;
    private final ClubRepository clubRepository;
    private final PricingStrategyResolver pricingStrategyResolver;
    private final ClubAccessGuard clubAccessGuard;
    private final Clock clock;

    public MatchService(
            MatchRepository matchRepository,
            PriceZoneRepository priceZoneRepository,
            MatchSeatRepository matchSeatRepository,
            StadiumRepository stadiumRepository,
            SectorRepository sectorRepository,
            SeatRepository seatRepository,
            ClubRepository clubRepository,
            PricingStrategyResolver pricingStrategyResolver,
            ClubAccessGuard clubAccessGuard,
            Clock clock
    ) {
        this.matchRepository = matchRepository;
        this.priceZoneRepository = priceZoneRepository;
        this.matchSeatRepository = matchSeatRepository;
        this.stadiumRepository = stadiumRepository;
        this.sectorRepository = sectorRepository;
        this.seatRepository = seatRepository;
        this.clubRepository = clubRepository;
        this.pricingStrategyResolver = pricingStrategyResolver;
        this.clubAccessGuard = clubAccessGuard;
        this.clock = clock;
    }

    @Transactional
    public MatchResponse createMatch(CreateMatchRequest request, AuthenticatedUser actor) {
        clubAccessGuard.requireClubAccess(actor, request.homeClubId());
        MatchStatus initialStatus = validateCreateRequest(request);
        Stadium stadium = findStadium(request.stadiumId());
        Club homeClub = findClub(request.homeClubId(), "Home club");
        Club awayClub = findClub(request.awayClubId(), "Away club");
        List<Sector> sectors = sectorRepository.findByStadiumId(stadium.getId());
        if (sectors.isEmpty()) {
            throw new DomainException("Stadium has no sectors configured: " + stadium.getId());
        }
        Map<Long, Sector> sectorsById = byId(sectors);
        Map<Long, BigDecimal> overridePrices =
                parseAndValidateOverrides(request.priceZones(), sectorsById, stadium.getId());

        if (matchRepository.existsByStadiumIdAndSlotKickoffAt(stadium.getId(), request.kickoffAt())) {
            throw new ConflictException("The stadium already has a match at " + request.kickoffAt());
        }
        Match match = matchRepository.save(new Match(stadium, homeClub, awayClub, request.kickoffAt(), initialStatus));
        createMatchSeats(match, sectorsById, createPriceZones(match, sectors, overridePrices));
        return MatchResponse.from(match);
    }

    @Transactional
    public List<PriceZoneResponse> updatePriceZones(
            Long matchId,
            List<PriceZoneRequest> requests,
            AuthenticatedUser actor
    ) {
        if (requests == null || requests.isEmpty()) {
            throw new DomainException("At least one price zone update is required");
        }
        Match match = lockAccessibleMatch(matchId, actor);
        if (match.getStatus().isFinal()) {
            throw new ConflictException("Prices cannot change for a " + match.getStatus() + " match");
        }
        Long stadiumId = match.getStadium().getId();
        Map<Long, Sector> sectorsById = byId(sectorRepository.findByStadiumId(stadiumId));
        Map<Long, BigDecimal> updatedPrices = parseAndValidateOverrides(requests, sectorsById, stadiumId);

        // built before the seat updates, which clear the persistence context
        List<PriceZoneResponse> response = upsertPriceZones(match, sectorsById, updatedPrices).stream()
                .map(PriceZoneResponse::from)
                .toList();
        updateUnsoldSeatPrices(matchId, updatedPrices, sectorsById);
        return response;
    }

    @Transactional
    public MatchResponse updateStatus(Long matchId, MatchStatus status, AuthenticatedUser actor) {
        Match match = lockAccessibleMatch(matchId, actor);
        if (!match.getStatus().canTransitionTo(status)) {
            throw new ConflictException("Match status cannot change from " + match.getStatus() + " to " + status);
        }
        match.setStatus(status);
        return MatchResponse.from(match);
    }

    @Transactional(readOnly = true)
    public List<MatchResponse> getAll() {
        return matchRepository.findAll().stream()
                .map(MatchResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public MatchResponse getById(Long id) {
        Match match = matchRepository.findWithDetailsById(id)
                .orElseThrow(() -> ResourceNotFoundException.matchNotFound(id));
        return MatchResponse.from(match);
    }

    @Transactional(readOnly = true)
    public List<MatchSeatResponse> getMatchSeats(Long matchId) {
        if (!matchRepository.existsById(matchId)) {
            throw ResourceNotFoundException.matchNotFound(matchId);
        }
        return matchSeatRepository.findByMatchId(matchId).stream()
                .map(MatchSeatResponse::from)
                .toList();
    }

    /** Returns the status the new match starts in. */
    private MatchStatus validateCreateRequest(CreateMatchRequest request) {
        if (request.homeClubId().equals(request.awayClubId())) {
            throw new DomainException("Home club and away club must be different");
        }
        if (request.kickoffAt() == null) {
            throw new DomainException("Match kickoff time is required");
        }
        if (!request.kickoffAt().isAfter(clock.instant())) {
            throw new DomainException("Match kickoff time must be in the future");
        }
        MatchStatus initialStatus = request.status() == null ? MatchStatus.ON_SALE : request.status();
        if (initialStatus != MatchStatus.SCHEDULED && initialStatus != MatchStatus.ON_SALE) {
            throw new DomainException("A new match must be SCHEDULED or ON_SALE");
        }
        return initialStatus;
    }

    private Stadium findStadium(Long stadiumId) {
        return stadiumRepository.findById(stadiumId)
                .orElseThrow(() -> new ResourceNotFoundException("Stadium not found: " + stadiumId));
    }

    private Club findClub(Long clubId, String label) {
        return clubRepository.findById(clubId)
                .orElseThrow(() -> new ResourceNotFoundException(label + " not found: " + clubId));
    }

    private Match lockAccessibleMatch(Long matchId, AuthenticatedUser actor) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> ResourceNotFoundException.matchNotFound(matchId));
        clubAccessGuard.requireClubAccess(actor, match.getHomeClub().getId());
        return match;
    }

    private static Map<Long, Sector> byId(List<Sector> sectors) {
        return sectors.stream().collect(Collectors.toMap(Sector::getId, Function.identity()));
    }

    /** Returns the price of each new zone by sector id. */
    private Map<Long, BigDecimal> createPriceZones(
            Match match,
            List<Sector> sectors,
            Map<Long, BigDecimal> overridePrices
    ) {
        Map<Long, BigDecimal> zonePrices = new HashMap<>();
        List<PriceZone> priceZones = new ArrayList<>(sectors.size());
        for (Sector sector : sectors) {
            BigDecimal zonePrice = Money.round(overridePrices.getOrDefault(sector.getId(), sector.getBasePrice()));
            zonePrices.put(sector.getId(), zonePrice);
            priceZones.add(new PriceZone(match, sector, zonePrice));
        }
        priceZoneRepository.saveAll(priceZones);
        return zonePrices;
    }

    private void createMatchSeats(Match match, Map<Long, Sector> sectorsById, Map<Long, BigDecimal> zonePrices) {
        List<Seat> seats = seatRepository.findBySectorIdIn(sectorsById.keySet());
        List<MatchSeat> matchSeats = new ArrayList<>(seats.size());
        for (Seat seat : seats) {
            Sector sector = sectorsById.get(seat.getSector().getId());
            BigDecimal price = pricingStrategyResolver.resolvePrice(zonePrices.get(sector.getId()), seat, sector);
            matchSeats.add(new MatchSeat(match, seat, price));
        }
        matchSeatRepository.saveAll(matchSeats);
    }

    private List<PriceZone> upsertPriceZones(
            Match match,
            Map<Long, Sector> sectorsById,
            Map<Long, BigDecimal> prices
    ) {
        Map<Long, PriceZone> existingZones = priceZoneRepository.findByMatchId(match.getId()).stream()
                .collect(Collectors.toMap(zone -> zone.getSector().getId(), Function.identity()));
        List<PriceZone> zones = new ArrayList<>(prices.size());
        prices.forEach((sectorId, price) -> {
            PriceZone zone = existingZones.get(sectorId);
            if (zone == null) {
                zone = new PriceZone(match, sectorsById.get(sectorId), price);
            } else {
                zone.setPrice(price);
            }
            zones.add(zone);
        });
        priceZoneRepository.saveAll(zones);
        return zones;
    }

    private void updateUnsoldSeatPrices(
            Long matchId,
            Map<Long, BigDecimal> zonePrices,
            Map<Long, Sector> sectorsById
    ) {
        Map<BigDecimal, List<Long>> seatIdsByPrice = new HashMap<>();
        for (Seat seat : seatRepository.findBySectorIdIn(zonePrices.keySet())) {
            Long sectorId = seat.getSector().getId();
            BigDecimal price = pricingStrategyResolver.resolvePrice(
                    zonePrices.get(sectorId), seat, sectorsById.get(sectorId));
            seatIdsByPrice.computeIfAbsent(price, key -> new ArrayList<>()).add(seat.getId());
        }
        seatIdsByPrice.forEach((price, seatIds) -> {
            Collections.sort(seatIds);
            for (int from = 0; from < seatIds.size(); from += SEAT_UPDATE_CHUNK_SIZE) {
                int to = Math.min(from + SEAT_UPDATE_CHUNK_SIZE, seatIds.size());
                matchSeatRepository.updateUnsoldSeatPrices(matchId, seatIds.subList(from, to), price);
            }
        });
    }

    private Map<Long, BigDecimal> parseAndValidateOverrides(
            List<PriceZoneRequest> requests,
            Map<Long, Sector> sectorsById,
            Long stadiumId
    ) {
        Map<Long, BigDecimal> result = new HashMap<>();
        if (requests == null) {
            return result;
        }
        Set<Long> seenSectorIds = new HashSet<>();
        for (PriceZoneRequest request : requests) {
            if (request.sectorId() == null) {
                throw new DomainException("Sector ID is required for price zone");
            }
            if (!seenSectorIds.add(request.sectorId())) {
                throw new DomainException("Duplicate price zone for sector: " + request.sectorId());
            }
            if (!sectorsById.containsKey(request.sectorId())) {
                throw new DomainException(
                        "Sector " + request.sectorId() + " does not belong to stadium " + stadiumId
                );
            }
            if (request.price() == null || request.price().compareTo(BigDecimal.ZERO) < 0) {
                throw new DomainException("Price zone price must be non-negative for sector: " + request.sectorId());
            }
            result.put(request.sectorId(), Money.round(request.price()));
        }
        return result;
    }
}
