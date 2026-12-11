package bg.tues.tribuna.stats;

import bg.tues.tribuna.auth.AuthenticatedUser;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
@PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/matches/{matchId}")
    public MatchStatsResponse matchStats(
            @PathVariable Long matchId,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return statsService.getMatchStats(matchId, actor);
    }

    @GetMapping("/overview")
    @PreAuthorize("hasRole('ADMIN')")
    public OverviewStatsResponse overview() {
        return statsService.getOverview();
    }
}
