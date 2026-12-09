package bg.tues.tribuna.ticket;

import bg.tues.tribuna.order.Order;
import bg.tues.tribuna.match.MatchSeat;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "tickets")
public class Ticket {

    static final int QR_CODE_MAX_LENGTH = 120;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_seat_id", nullable = false, unique = true)
    private MatchSeat matchSeat;

    @Column(name = "qr_code", nullable = false, unique = true, length = QR_CODE_MAX_LENGTH)
    private String qrCode;

    @Column(name = "checked_in", nullable = false)
    private boolean checkedIn;

    @Column(name = "checked_in_at")
    private Instant checkedInAt;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    protected Ticket() {
    }

    public Ticket(Order order, MatchSeat matchSeat, String qrCode) {
        this.order = Objects.requireNonNull(order, "order must not be null");
        this.matchSeat = Objects.requireNonNull(matchSeat, "matchSeat must not be null");
        this.qrCode = Objects.requireNonNull(qrCode, "qrCode must not be null");
        this.checkedIn = false;
        this.issuedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public MatchSeat getMatchSeat() {
        return matchSeat;
    }

    public String getQrCode() {
        return qrCode;
    }

    public boolean isCheckedIn() {
        return checkedIn;
    }

    public Instant getCheckedInAt() {
        return checkedInAt;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }
}
