package bg.tues.tribuna.match;

import bg.tues.tribuna.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchService matchService;

    public MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    @GetMapping
    public List<MatchResponse> getAll() {
        return matchService.getAll();
    }

    @GetMapping("/current")
    public CurrentMatchResponse getCurrent(@RequestParam String stadium) {
        return matchService.getCurrent(stadium);
    }

    @GetMapping("/{id}")
    public MatchResponse getById(@PathVariable Long id) {
        return matchService.getById(id);
    }

    @GetMapping("/{id}/seats")
    public List<MatchSeatResponse> getMatchSeats(@PathVariable Long id) {
        return matchService.getMatchSeats(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public MatchResponse createMatch(
            @Valid @RequestBody CreateMatchRequest request,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return matchService.createMatch(request, actor);
    }

    @PutMapping("/{id}/price-zones")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public List<PriceZoneResponse> updatePriceZones(
            @PathVariable Long id,
            @RequestBody @NotEmpty List<@NotNull @Valid PriceZoneRequest> priceZones,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return matchService.updatePriceZones(id, priceZones, actor);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public MatchResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateMatchStatusRequest request,
            @AuthenticationPrincipal AuthenticatedUser actor
    ) {
        return matchService.updateStatus(id, request.status(), actor);
    }
}
