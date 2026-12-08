package bg.tues.tribuna.match;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.stadium.Stadium;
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
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stadium_id", nullable = false)
    private Stadium stadium;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "home_club_id", nullable = false)
    private Club homeClub;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "away_club_id", nullable = false)
    private Club awayClub;

    @Column(name = "kickoff_at", nullable = false)
    private Instant kickoffAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MatchStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "slot_kickoff_at")
    private Instant slotKickoffAt;

    protected Match() {
    }

    public Match(Stadium stadium, Club homeClub, Club awayClub, Instant kickoffAt, MatchStatus status) {
        this.stadium = stadium;
        this.homeClub = homeClub;
        this.awayClub = awayClub;
        this.kickoffAt = kickoffAt;
        this.status = status;
        this.slotKickoffAt = status == MatchStatus.CANCELLED ? null : kickoffAt;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Stadium getStadium() {
        return stadium;
    }

    public Club getHomeClub() {
        return homeClub;
    }

    public Club getAwayClub() {
        return awayClub;
    }

    public Instant getKickoffAt() {
        return kickoffAt;
    }

    public MatchStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean hasKickedOff(Instant now) {
        return !kickoffAt.isAfter(now);
    }

    public void setStatus(MatchStatus status) {
        this.status = status;
        if (status == MatchStatus.CANCELLED) {
            slotKickoffAt = null;
        }
    }
}
