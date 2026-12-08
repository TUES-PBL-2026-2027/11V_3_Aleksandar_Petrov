package bg.tues.tribuna.stadium;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stadiums")
public class StadiumController {

    private final StadiumService stadiumService;

    public StadiumController(StadiumService stadiumService) {
        this.stadiumService = stadiumService;
    }

    @GetMapping
    public List<StadiumSummaryResponse> getAll() {
        return stadiumService.getAll();
    }

    @GetMapping("/{id}")
    public StadiumSummaryResponse getById(@PathVariable Long id) {
        return stadiumService.getById(id);
    }

    @GetMapping("/{id}/sectors")
    public List<SectorResponse> getSectors(@PathVariable Long id) {
        return stadiumService.getSectors(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public StadiumSummaryResponse upload(@Valid @RequestBody StadiumUploadRequest request) {
        return stadiumService.upload(request);
    }
}
