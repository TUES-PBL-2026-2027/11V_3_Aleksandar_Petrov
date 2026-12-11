package bg.tues.tribuna.booking;

import bg.tues.tribuna.order.Order;
import bg.tues.tribuna.order.OrderStatus;
import bg.tues.tribuna.ticket.TicketResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        Long matchId,
        BigDecimal totalAmount,
        OrderStatus status,
        Instant createdAt,
        Instant paidAt,
        List<TicketResponse> tickets
) {
    public static OrderResponse from(Order order, List<TicketResponse> tickets) {
        return new OrderResponse(
                order.getId(),
                order.getMatch().getId(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCreatedAt(),
                order.getPaidAt(),
                tickets
        );
    }
}
