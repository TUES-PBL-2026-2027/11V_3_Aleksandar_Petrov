package bg.tues.tribuna.stats;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.ClubAccessGuard;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.common.Ids;
import bg.tues.tribuna.common.ResourceNotFoundException;
import bg.tues.tribuna.match.Match;
import bg.tues.tribuna.match.MatchRepository;
import bg.tues.tribuna.match.MatchSeatRepository;
import bg.tues.tribuna.match.SectorStatusTotals;
import bg.tues.tribuna.order.OrderRepository;
import bg.tues.tribuna.order.OrderStatus;
import bg.tues.tribuna.stadium.StadiumRepository;
import bg.tues.tribuna.ticket.SectorRevenue;
import bg.tues.tribuna.ticket.TicketRepository;
import java.util.function.ToLongFunction;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
// every query of one report must see the same snapshot, or counts and revenue disagree
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class StatsService {

    private final MatchRepository matchRepository;
    private final MatchSeatRepository matchSeatRepository;
    private final TicketRepository ticketRepository;
    private final ClubRepository clubRepository;
    private final StadiumRepository stadiumRepository;
    private final OrderRepository orderRepository;
    private final ClubAccessGuard clubAccessGuard;

    public StatsService(
            MatchRepository matchRepository,
            MatchSeatRepository matchSeatRepository,
            TicketRepository ticketRepository,
            ClubRepository clubRepository,
            StadiumRepository stadiumRepository,
            OrderRepository orderRepository,
            ClubAccessGuard clubAccessGuard
    ) {
        this.matchRepository = matchRepository;
        this.matchSeatRepository = matchSeatRepository;
        this.ticketRepository = ticketRepository;
        this.clubRepository = clubRepository;
        this.stadiumRepository = stadiumRepository;
        this.orderRepository = orderRepository;
        this.clubAccessGuard = clubAccessGuard;
    }

    public MatchStatsResponse getMatchStats(Long matchId, AuthenticatedUser actor) {
        requireAccessibleMatch(matchId, actor);
        List<SectorStats> sectors = collectSectorStats(matchId);
        long checkedIn = ticketRepository.countByMatchSeatMatchIdAndCheckedInTrue(matchId);
        return new MatchStatsResponse(
                matchId,
                sum(sectors, SectorStats::total),
                sum(sectors, SectorStats::free),
                sum(sectors, SectorStats::held),
                sum(sectors, SectorStats::sold),
                checkedIn,
                sectors.stream().map(SectorStats::revenue).reduce(BigDecimal.ZERO, BigDecimal::add),
                sectors
        );
    }

    public OverviewStatsResponse getOverview() {
        BigDecimal totalRevenue = orderRepository.sumTotalAmountByStatus(OrderStatus.PAID);
        return new OverviewStatsResponse(
                clubRepository.count(),
                stadiumRepository.count(),
                matchRepository.count(),
                ticketRepository.countByOrderStatus(OrderStatus.PAID),
                totalRevenue == null ? BigDecimal.ZERO : totalRevenue
        );
    }

    private void requireAccessibleMatch(Long matchId, AuthenticatedUser actor) {
        Ids.requirePositive(matchId, "matchId");
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> ResourceNotFoundException.matchNotFound(matchId));
        clubAccessGuard.requireClubAccess(actor, match.getHomeClub().getId());
    }

    private List<SectorStats> collectSectorStats(Long matchId) {
        Map<String, BigDecimal> revenue = ticketRepository.sumBySector(matchId, OrderStatus.PAID).stream()
                .collect(Collectors.toMap(SectorRevenue::sectorCode, SectorRevenue::revenue));
        Map<String, SectorAccumulator> bySector = new TreeMap<>();
        for (SectorStatusTotals totals : matchSeatRepository.sumBySectorAndStatus(matchId)) {
            bySector.computeIfAbsent(totals.sectorCode(), code -> new SectorAccumulator(
                    code, totals.sectorName(), revenue.getOrDefault(code, BigDecimal.ZERO)))
                    .add(totals);
        }
        return bySector.values().stream().map(SectorAccumulator::toSectorStats).toList();
    }

    private static long sum(List<SectorStats> sectors, ToLongFunction<SectorStats> count) {
        return sectors.stream().mapToLong(count).sum();
    }

    private static final class SectorAccumulator {
        private final String code;
        private final String name;
        private long total;
        private long sold;
        private long held;
        private long free;
        private final BigDecimal revenue;

        private SectorAccumulator(String code, String name, BigDecimal revenue) {
            this.code = code;
            this.name = name;
            this.revenue = revenue;
        }

        private void add(SectorStatusTotals totals) {
            total += totals.count();
            switch (totals.status()) {
                case FREE -> free += totals.count();
                case HELD -> held += totals.count();
                case SOLD -> sold += totals.count();
            }
        }

        private SectorStats toSectorStats() {
            return new SectorStats(code, name, total, sold, held, free, revenue);
        }
    }
}
