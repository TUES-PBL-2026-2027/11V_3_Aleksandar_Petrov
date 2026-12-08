package bg.tues.tribuna.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(
        @NotBlank @Email @Size(max = 180) String email,
        @NotBlank @ValidPassword String password,
        @NotBlank @Size(max = 120) String fullName,
        @NotNull UserRole role,
        Long clubId
) {
}
