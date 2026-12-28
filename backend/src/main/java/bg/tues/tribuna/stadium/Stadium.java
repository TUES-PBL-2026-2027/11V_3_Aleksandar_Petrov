package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.Slug;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "stadiums")
public class Stadium {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "club_id", nullable = false)
    private Club club;

    @Column(nullable = false, unique = true, length = Slug.MAX_LENGTH)
    private String slug;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(nullable = false)
    private int capacity;

    @Column(name = "layout_json", nullable = false, columnDefinition = "TEXT")
    private String layoutJson;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Stadium() {
    }

    public Stadium(Club club, String slug, String name, String city, int capacity, String layoutJson) {
        this.slug = slug;
        this.club = club;
        this.name = name;
        this.city = city;
        this.capacity = capacity;
        this.layoutJson = layoutJson;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Club getClub() {
        return club;
    }

    public String getSlug() {
        return slug;
    }

    public String getName() {
        return name;
    }

    public String getCity() {
        return city;
    }

    public int getCapacity() {
        return capacity;
    }

    public String getLayoutJson() {
        return layoutJson;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
