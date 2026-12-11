package bg.tues.tribuna.booking;

import bg.tues.tribuna.IntegrationTestSupport;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.SeatStatus;
import bg.tues.tribuna.order.Order;
import bg.tues.tribuna.order.OrderRepository;
import bg.tues.tribuna.order.OrderStatus;
import bg.tues.tribuna.ticket.Ticket;
import bg.tues.tribuna.ticket.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SeatHoldConcurrencyIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private TicketRepository ticketRepository;

    private Long matchId;
    private Long matchSeatId;
    private List<User> users;

    @BeforeEach
    void setUp() {
        matchId = newMatchOnSale(1);
        matchSeatId = seatIds(matchId).get(0);
        users = IntStream.range(0, 20).mapToObj(i -> newFan()).toList();
    }

    @Test
    void twentyConcurrentHoldsAllowExactlyOneWinner() throws Exception {
        int threads = users.size();
        List<Throwable> outcomes = race(threads,
                i -> bookingService.holdSeat(matchId, matchSeatId, users.get(i).getId()));

        assertThat(outcomes).filteredOn(Objects::isNull).hasSize(1);
        assertThat(outcomes).filteredOn(ConflictException.class::isInstance).hasSize(threads - 1);

        MatchSeat persisted = seat(matchSeatId);
        assertThat(persisted.getStatus()).isEqualTo(SeatStatus.HELD);
        assertThat(persisted.getHeldByUser()).isNotNull();
        assertThat(persisted.getHoldExpiresAt()).isAfter(Instant.now());
    }

    @Test
    void soldPriceIsTheOneFrozenByTheHold() {
        User buyer = users.get(0);
        BigDecimal raised = BASE_PRICE.add(BigDecimal.TEN);
        HoldSeatResponse hold = bookingService.holdSeat(matchId, matchSeatId, buyer.getId());

        Long seatId = hold.seatId();
        transactionTemplate.executeWithoutResult(status ->
                matchSeatRepository.updateUnsoldSeatPrices(matchId, List.of(seatId), raised));
        assertThat(seat(matchSeatId).getPrice()).isEqualByComparingTo(raised);

        OrderResponse order = bookingService.checkout(new CheckoutRequest(matchId, List.of(matchSeatId)), buyer.getId());

        assertThat(hold.price()).isEqualByComparingTo(BASE_PRICE);
        assertThat(order.totalAmount()).isEqualByComparingTo(BASE_PRICE);
        assertThat(seat(matchSeatId).getPrice()).isEqualByComparingTo(BASE_PRICE);
        assertThat(seat(matchSeatId).getHoldPrice()).isNull();
    }

    @Test
    void expiredHoldCanBeTakenOverByAnotherUser() {
        User firstUser = users.get(0);
        User secondUser = users.get(1);

        // insert an already-expired hold directly to simulate elapsed hold time
        Instant past = Instant.now().minusSeconds(60);
        Integer acquired = transactionTemplate.execute(status ->
                matchSeatRepository.acquireHold(matchId, matchSeatId, firstUser, past, past.minusSeconds(60))
        );
        assertThat(acquired).isEqualTo(1);

        HoldSeatResponse takeover = bookingService.holdSeat(matchId, matchSeatId, secondUser.getId());

        assertThat(takeover.status()).isEqualTo(SeatStatus.HELD);
        MatchSeat persisted = seat(matchSeatId);
        assertThat(persisted.getHeldByUser().getId()).isEqualTo(secondUser.getId());
    }

    @Test
    void checkoutIssuesSingleTicketAndDatabaseRejectsDuplicateTicketForSameSeat() {
        User buyer = users.get(0);
        bookingService.holdSeat(matchId, matchSeatId, buyer.getId());

        OrderResponse orderResponse = bookingService.checkout(
                new CheckoutRequest(matchId, List.of(matchSeatId)),
                buyer.getId()
        );

        assertThat(orderResponse.status()).isEqualTo(OrderStatus.PAID);
        assertThat(orderResponse.tickets()).hasSize(1);

        MatchSeat soldSeat = seat(matchSeatId);
        assertThat(soldSeat.getStatus()).isEqualTo(SeatStatus.SOLD);

        Order existingOrder = orderRepository.findById(orderResponse.id()).orElseThrow();
        assertThatThrownBy(() -> ticketRepository.saveAndFlush(new Ticket(existingOrder, soldSeat, "TRB-DUP-000000000000000000000000")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
