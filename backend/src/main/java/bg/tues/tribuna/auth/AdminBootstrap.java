package bg.tues.tribuna.auth;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final String ADMIN_NAME = "Administrator";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Validator validator;
    private final String email;
    private final String password;

    public AdminBootstrap(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            Validator validator,
            @Value("${tribuna.admin.email:}") String email,
            @Value("${tribuna.admin.password:}") String password
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.validator = validator;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank()) {
            return;
        }
        if (email.isBlank() || password.isBlank()) {
            throw new IllegalStateException("Set both tribuna.admin.email and tribuna.admin.password, or neither");
        }
        String normalizedEmail = AuthService.normalizeEmail(email);
        Set<ConstraintViolation<RegisterRequest>> violations =
                validator.validate(new RegisterRequest(normalizedEmail, password, ADMIN_NAME));
        if (!violations.isEmpty()) {
            throw new IllegalStateException("Invalid admin configuration: " + violations.stream()
                    .map(violation -> "tribuna.admin." + violation.getPropertyPath() + " " + violation.getMessage())
                    .sorted()
                    .collect(Collectors.joining(", ")));
        }
        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresentOrElse(
                existing -> {
                    if (existing.getRole() != UserRole.ADMIN) {
                        throw new IllegalStateException(
                                "tribuna.admin.email belongs to an account that is not an admin");
                    }
                },
                () -> userRepository.save(new User(
                        normalizedEmail, passwordEncoder.encode(password), ADMIN_NAME, UserRole.ADMIN, null)));
    }
}
