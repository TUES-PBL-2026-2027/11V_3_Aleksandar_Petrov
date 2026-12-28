package bg.tues.tribuna.catalog;

import bg.tues.tribuna.stadium.SectorSpec;

import java.time.Instant;
import java.util.List;

/** One file of catalog/stadiums: the upload of a stadium with its home club's slug, and its coming match. */
record CatalogStadium(String slug, String club, String name, String city, List<SectorSpec> sectors, CatalogMatch match) {

    record CatalogMatch(String away, Instant kickoffAt, List<String> soldOut) {
    }
}
