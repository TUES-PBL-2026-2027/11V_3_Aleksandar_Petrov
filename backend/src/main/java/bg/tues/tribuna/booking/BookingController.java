package bg.tues.tribuna.booking;

import bg.tues.tribuna.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/api/matches/{matchId}/holds")
    public HoldSeatResponse holdSeat(
            @PathVariable Long matchId,
            @RequestBody @Valid HoldSeatRequest request,
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return bookingService.holdSeat(matchId, request.matchSeatId(), user.id());
    }

    @DeleteMapping("/api/matches/{matchId}/holds/{matchSeatId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void releaseHold(
            @PathVariable Long matchId,
            @PathVariable Long matchSeatId,
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        bookingService.releaseHold(matchId, matchSeatId, user.id());
    }

    @PostMapping("/api/orders/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse checkout(
            @RequestBody @Valid CheckoutRequest request,
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return bookingService.checkout(request, user.id());
    }

    @GetMapping("/api/orders/me")
    public List<OrderResponse> myOrders(@AuthenticationPrincipal AuthenticatedUser user) {
        return bookingService.getUserOrders(user.id());
    }
}
