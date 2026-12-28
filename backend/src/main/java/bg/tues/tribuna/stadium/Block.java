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
@Table(name = "blocks")
public class Block {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sector_id", nullable = false)
    private Sector sector;

    @Column(nullable = false, length = 32)
    private String code;

    // the block's own price above the sector's base price; null when it has none
    @Column(precision = 10, scale = 2)
    private BigDecimal surcharge;

    @Column(name = "is_vip", nullable = false)
    private boolean vip;

    @Column(name = "is_standing", nullable = false)
    private boolean standing;

    protected Block() {
    }

    public Block(Sector sector, String code, BigDecimal surcharge, boolean vip, boolean standing) {
        this.sector = sector;
        this.code = code;
        this.surcharge = surcharge;
        this.vip = vip;
        this.standing = standing;
    }

    public Long getId() {
        return id;
    }

    public Sector getSector() {
        return sector;
    }

    public String getCode() {
        return code;
    }

    public BigDecimal getSurcharge() {
        return surcharge;
    }

    public boolean isVip() {
        return vip;
    }

    public boolean isStanding() {
        return standing;
    }
}
