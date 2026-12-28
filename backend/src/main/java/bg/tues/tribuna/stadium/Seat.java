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
    @JoinColumn(name = "block_id", nullable = false)
    private Block block;

    @Column(name = "row_num", nullable = false)
    private int rowNum;

    @Column(name = "seat_num", nullable = false)
    private int seatNum;

    protected Seat() {
    }

    public Seat(Block block, int rowNum, int seatNum) {
        this.block = block;
        this.rowNum = rowNum;
        this.seatNum = seatNum;
    }

    public Long getId() {
        return id;
    }

    public Block getBlock() {
        return block;
    }

    public int getRowNum() {
        return rowNum;
    }

    public int getSeatNum() {
        return seatNum;
    }

    /** The id the site knows the seat by. */
    public String code() {
        return block.getCode() + "-R" + rowNum + "-N" + seatNum;
    }
}
