package bg.tues.tribuna.stadium;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "seats")
public class Seat {

    // must match INCREMENT BY of seats_seq
    private static final int ID_ALLOCATION = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seats_seq")
    @SequenceGenerator(name = "seats_seq", sequenceName = "seats_seq", allocationSize = Seat.ID_ALLOCATION)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sector_id", nullable = false)
    private Sector sector;

    @Column(name = "block_code", nullable = false, length = 32)
    private String blockCode;

    @Column(name = "row_num", nullable = false)
    private int rowNum;

    @Column(name = "seat_num", nullable = false)
    private int seatNum;

    @Column(name = "is_standing", nullable = false)
    private boolean standing;

    protected Seat() {
    }

    public Seat(Sector sector, String blockCode, int rowNum, int seatNum, boolean standing) {
        this.sector = sector;
        this.blockCode = blockCode;
        this.rowNum = rowNum;
        this.seatNum = seatNum;
        this.standing = standing;
    }

    public Long getId() {
        return id;
    }

    public Sector getSector() {
        return sector;
    }

    public String getBlockCode() {
        return blockCode;
    }

    public int getRowNum() {
        return rowNum;
    }

    public int getSeatNum() {
        return seatNum;
    }

    public boolean isStanding() {
        return standing;
    }
}
