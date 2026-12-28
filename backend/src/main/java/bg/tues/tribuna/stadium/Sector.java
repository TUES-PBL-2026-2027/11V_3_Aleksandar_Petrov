package bg.tues.tribuna.stadium;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "sectors")
public class Sector {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stadium_id", nullable = false)
    private Stadium stadium;

    @Column(nullable = false, length = 16)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "base_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Column(name = "is_closed", nullable = false)
    private boolean closed;

    @Column(name = "is_guests", nullable = false)
    private boolean guests;

    protected Sector() {
    }

    public Sector(Stadium stadium, String code, String name, BigDecimal basePrice, boolean closed, boolean guests) {
        this.closed = closed;
        this.guests = guests;
        this.stadium = stadium;
        this.code = code;
        this.name = name;
        this.basePrice = basePrice;
    }

    public Long getId() {
        return id;
    }

    public Stadium getStadium() {
        return stadium;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public boolean isClosed() {
        return closed;
    }

    public boolean isGuests() {
        return guests;
    }

    public BigDecimal getBasePrice() {
        return basePrice;
    }
}
