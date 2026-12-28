package bg.tues.tribuna.club;

import bg.tues.tribuna.common.Slug;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateClubRequest(
        @NotBlank @Size(max = Slug.MAX_LENGTH) @Pattern(regexp = Slug.PATTERN) String slug,
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Size(max = 80) String city,
        @Min(1) @Max(2) int league,
        @Size(max = 500) String logoUrl
) {
}
