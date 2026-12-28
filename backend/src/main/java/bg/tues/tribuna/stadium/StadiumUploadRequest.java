package bg.tues.tribuna.stadium;

import bg.tues.tribuna.common.Slug;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record StadiumUploadRequest(
        @NotNull Long clubId,
        @NotBlank @Size(max = Slug.MAX_LENGTH) @Pattern(regexp = Slug.PATTERN) String slug,
        @NotBlank @Size(max = 160) String name,
        @NotBlank @Size(max = 80) String city,
        @NotEmpty List<@NotNull @Valid SectorSpec> sectors
) {
}
