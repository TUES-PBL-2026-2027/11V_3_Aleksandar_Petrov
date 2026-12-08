package bg.tues.tribuna.match;

import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.stadium.Seat;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "match_seats")
public class MatchSeat {

    private static final int ID_BLOCK_SIZE = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "match_seats_seq")
    @SequenceGenerator(name = "match_seats_seq", sequenceName = "match_seats_seq", allocationSize = ID_BLOCK_SIZE)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seat_id", nullable = false)
    private Seat seat;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private SeatStatus status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "held_by_user_id")
    private User heldByUser;

    @Column(name = "hold_expires_at")
    private Instant holdExpiresAt;

    @Column(name = "hold_price", precision = 10, scale = 2)
    private BigDecimal holdPrice;

    protected MatchSeat() {
    }

    public MatchSeat(Match match, Seat seat, BigDecimal price) {
        this.match = match;
        this.seat = seat;
        this.price = price;
        this.status = SeatStatus.FREE;
    }

    public Long getId() {
        return id;
    }

    public Match getMatch() {
        return match;
    }

    public Seat getSeat() {
        return seat;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public SeatStatus getStatus() {
        return status;
    }

    public User getHeldByUser() {
        return heldByUser;
    }

    public Instant getHoldExpiresAt() {
        return holdExpiresAt;
    }

    public BigDecimal getHoldPrice() {
        return holdPrice;
    }
}
