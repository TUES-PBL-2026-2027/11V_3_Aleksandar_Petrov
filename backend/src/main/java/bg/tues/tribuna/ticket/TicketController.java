package bg.tues.tribuna.ticket;

import bg.tues.tribuna.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping("/me")
    public List<TicketResponse> myTickets(@AuthenticationPrincipal AuthenticatedUser user) {
        return ticketService.getUserTickets(user.id());
    }

    @PostMapping("/check-in")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public TicketResponse checkIn(
            @RequestBody @Valid CheckInRequest request,
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ticketService.checkIn(request.qrCode(), user);
    }
}
