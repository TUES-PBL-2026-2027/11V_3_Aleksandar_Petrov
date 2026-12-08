package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;

public interface StadiumFactory {

    StadiumAggregate build(Club club, StadiumUploadRequest request, String rawLayoutJson);
}
