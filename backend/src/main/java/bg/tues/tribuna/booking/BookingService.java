package bg.tues.tribuna.booking;

import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRepository;
import bg.tues.tribuna.common.BookingConstants;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.ForbiddenException;
import bg.tues.tribuna.common.Ids;
import bg.tues.tribuna.common.ResourceNotFoundException;
import bg.tues.tribuna.match.Match;
import bg.tues.tribuna.match.MatchRepository;
import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.MatchSeatRepository;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.match.SeatStatus;
import bg.tues.tribuna.order.Order;
import bg.tues.tribuna.order.OrderRepository;
import bg.tues.tribuna.order.OrderStatus;
import bg.tues.tribuna.ticket.QrCodeGenerator;
import bg.tues.tribuna.ticket.Ticket;
import bg.tues.tribuna.ticket.TicketRepository;
import bg.tues.tribuna.ticket.TicketResponse;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private final MatchRepository matchRepository;
    private final MatchSeatRepository matchSeatRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final TicketRepository ticketRepository;
    private final QrCodeGenerator qrCodeGenerator;
    private final SeatStatusPublisher seatStatusPublisher;
    private final Clock clock;

    public BookingService(
            MatchRepository matchRepository,
            MatchSeatRepository matchSeatRepository,
            UserRepository userRepository,
            OrderRepository orderRepository,
            TicketRepository ticketRepository,
            QrCodeGenerator qrCodeGenerator,
            SeatStatusPublisher seatStatusPublisher,
            Clock clock
    ) {
        this.matchRepository = matchRepository;
        this.matchSeatRepository = matchSeatRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.ticketRepository = ticketRepository;
        this.qrCodeGenerator = qrCodeGenerator;
        this.seatStatusPublisher = seatStatusPublisher;
        this.clock = clock;
    }

    @Transactional
    public HoldSeatResponse holdSeat(Long matchId, Long matchSeatId, Long userId) {
        Ids.requirePositive(matchId, "matchId");
        Ids.requirePositive(matchSeatId, "matchSeatId");
        Ids.requirePositive(userId, "userId");

        Match match = lockMatch(matchId);
        User user = lockUser(userId);
        Instant now = clock.instant();
        requireOpenForSale(match, now);
        requireBelowHoldLimit(matchId, userId, now);

        Instant expiresAt = now.plus(Duration.ofMinutes(BookingConstants.HOLD_DURATION_MINUTES));
        if (matchSeatRepository.acquireHold(matchId, matchSeatId, user, expiresAt, now) == 0) {
            findSeat(matchId, matchSeatId);
            throw new ConflictException("Seat is already held or sold: " + matchSeatId);
        }

        MatchSeat seat = findSeat(matchId, matchSeatId);
        seatStatusPublisher.publish(SeatStatusEvent.of(seat, SeatStatus.HELD, expiresAt));
        return new HoldSeatResponse(matchSeatId, seat.getSeat().getId(), SeatStatus.HELD, expiresAt, seat.getHoldPrice());
    }

    @Transactional
    public void releaseHold(Long matchId, Long matchSeatId, Long userId) {
        Ids.requirePositive(matchId, "matchId");
        Ids.requirePositive(matchSeatId, "matchSeatId");
        Ids.requirePositive(userId, "userId");

        if (matchSeatRepository.releaseHold(matchId, matchSeatId, userId) == 0) {
            MatchSeat existing = findSeat(matchId, matchSeatId);
            if (existing.getStatus() == SeatStatus.HELD
                    && existing.getHeldByUser() != null
                    && !existing.getHeldByUser().getId().equals(userId)) {
                throw new ForbiddenException("Cannot release another user's seat hold");
            }
            throw new ConflictException("Seat is not held by current user");
        }

        seatStatusPublisher.publish(SeatStatusEvent.of(findSeat(matchId, matchSeatId), SeatStatus.FREE, null));
    }

    @Transactional
    public OrderResponse checkout(CheckoutRequest request, Long userId) {
        List<Long> seatIds = validatedSeatIds(request, userId);

        Match match = lockMatch(request.matchId());
        // user before any seat, same order as holdSeat, so the two can't deadlock
        User user = lockUser(userId);
        Instant now = clock.instant();
        requireOpenForSale(match, now);

        sellHeldSeats(match.getId(), seatIds, userId, now);
        List<MatchSeat> soldSeats = seatIds.stream().map(id -> findSeat(match.getId(), id)).toList();

        Order order = savePaidOrder(user, match, soldSeats, now);
        List<TicketResponse> tickets = issueTickets(order, soldSeats);
        publishSold(soldSeats);
        return OrderResponse.from(order, tickets);
    }

    @Transactional
    public int expireStaleHolds() {
        // one batch per run; a backlog drains over the following runs
        List<MatchSeat> expired = matchSeatRepository.lockExpiredHolds(
                clock.instant(), Limit.of(BookingConstants.QUERY_CHUNK_SIZE));
        if (expired.isEmpty()) {
            return 0;
        }

        List<Long> ids = expired.stream().map(MatchSeat::getId).toList();
        // one query for the seat codes, built before the release clears the persistence context
        List<SeatStatusEvent> events = matchSeatRepository.findWithSeatByIdIn(ids).stream()
                .map(seat -> SeatStatusEvent.of(seat, SeatStatus.FREE, null))
                .toList();

        int released = matchSeatRepository.releaseLockedHolds(ids);
        events.forEach(seatStatusPublisher::publish);
        return released;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getUserOrders(Long userId) {
        Ids.requirePositive(userId, "userId");
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        Map<Long, List<TicketResponse>> ticketsByOrder = ticketRepository
                .findByOrderIdIn(orders.stream().map(Order::getId).toList()).stream()
                .map(TicketResponse::from)
                .collect(Collectors.groupingBy(TicketResponse::orderId));
        return orders.stream()
                .map(order -> OrderResponse.from(order, ticketsByOrder.getOrDefault(order.getId(), List.of())))
                .toList();
    }

    /** Returns the requested ids in ascending order, so concurrent multi-seat checkouts never deadlock. */
    private List<Long> validatedSeatIds(CheckoutRequest request, Long userId) {
        if (request == null || request.matchId() == null) {
            throw new DomainException("Checkout matchId is required");
        }
        Ids.requirePositive(userId, "userId");
        List<Long> requestedIds = request.matchSeatIds();
        if (requestedIds == null || requestedIds.isEmpty()) {
            throw new DomainException("At least one seat is required for checkout");
        }
        if (requestedIds.size() > BookingConstants.MAX_SEATS_PER_ORDER) {
            throw new DomainException("Cannot checkout more than " + BookingConstants.MAX_SEATS_PER_ORDER + " seats per order");
        }
        if (new HashSet<>(requestedIds).size() != requestedIds.size()) {
            throw new DomainException("Duplicate seat IDs in checkout request");
        }
        requestedIds.forEach(seatId -> Ids.requirePositive(seatId, "matchSeatId"));
        return requestedIds.stream().sorted().toList();
    }

    // must stay the first load of the match in the transaction, or its status may be stale
    private Match lockMatch(Long matchId) {
        return matchRepository.findByIdForShare(matchId)
                .orElseThrow(() -> ResourceNotFoundException.matchNotFound(matchId));
    }

    // row lock: one user's parallel holds must count each other
    private User lockUser(Long userId) {
        return userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
    }

    private void requireOpenForSale(Match match, Instant now) {
        if (match.getStatus() != MatchStatus.ON_SALE) {
            throw new DomainException("Match is not on sale");
        }
        if (match.hasKickedOff(now)) {
            throw new DomainException("Match has already kicked off");
        }
    }

    private void requireBelowHoldLimit(Long matchId, Long userId, Instant now) {
        long activeHolds = matchSeatRepository.countByMatchIdAndHeldByUserIdAndStatusAndHoldExpiresAtAfter(
                matchId, userId, SeatStatus.HELD, now
        );
        if (activeHolds >= BookingConstants.MAX_SEATS_PER_ORDER) {
            throw new DomainException("Maximum held seats per match reached: " + BookingConstants.MAX_SEATS_PER_ORDER);
        }
    }

    private MatchSeat findSeat(Long matchId, Long matchSeatId) {
        return matchSeatRepository.findById(matchSeatId)
                .filter(ms -> ms.getMatch().getId().equals(matchId))
                .orElseThrow(() -> new ResourceNotFoundException("Match seat not found: " + matchSeatId));
    }

    private void sellHeldSeats(Long matchId, List<Long> seatIds, Long userId, Instant now) {
        for (Long matchSeatId : seatIds) {
            if (matchSeatRepository.markSoldIfHeldBy(matchId, matchSeatId, userId, now) == 0) {
                findSeat(matchId, matchSeatId);
                throw new ConflictException("Seat hold is missing or expired: " + matchSeatId);
            }
        }
    }

    private Order savePaidOrder(User user, Match match, List<MatchSeat> soldSeats, Instant now) {
        BigDecimal totalAmount = soldSeats.stream().map(MatchSeat::getPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        Order order = new Order(user, match, totalAmount, OrderStatus.PENDING, now);
        order.markPaid(now);
        return orderRepository.save(order);
    }

    private List<TicketResponse> issueTickets(Order order, List<MatchSeat> soldSeats) {
        Long matchId = order.getMatch().getId();
        return soldSeats.stream()
                .map(seat -> ticketRepository.save(new Ticket(order, seat, qrCodeGenerator.generate(matchId))))
                .map(TicketResponse::from)
                .toList();
    }

    private void publishSold(List<MatchSeat> soldSeats) {
        for (MatchSeat seat : soldSeats) {
            seatStatusPublisher.publish(SeatStatusEvent.of(seat, SeatStatus.SOLD, null));
        }
    }
}
