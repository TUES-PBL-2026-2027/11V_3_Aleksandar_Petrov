package bg.tues.tribuna.auth;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.ResourceNotFoundException;
import bg.tues.tribuna.common.UnauthorizedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final ClubRepository clubRepository;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenService jwtTokenService,
            ClubRepository clubRepository
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
        this.clubRepository = clubRepository;
    }

    static String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        User saved = saveNewUser(request.email(), request.password(), request.fullName(), UserRole.FAN, null);
        String token = jwtTokenService.generateToken(saved);
        return new AuthResponse(token, saved.getId(), saved.getEmail(), saved.getFullName(), saved.getRole());
    }

    @Transactional
    public UserProfileResponse createUser(CreateUserRequest request) {
        Club club = switch (request.role()) {
            case ORGANIZER -> {
                if (request.clubId() == null) {
                    throw new DomainException("An organizer requires a clubId");
                }
                yield clubRepository.findById(request.clubId())
                        .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + request.clubId()));
            }
            case ADMIN -> {
                if (request.clubId() != null) {
                    throw new DomainException("An admin must not have a clubId");
                }
                yield null;
            }
            case FAN -> throw new DomainException("Fans register themselves");
        };
        return UserProfileResponse.from(
                saveNewUser(request.email(), request.password(), request.fullName(), request.role(), club));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        String token = jwtTokenService.generateToken(user);
        return new AuthResponse(token, user.getId(), user.getEmail(), user.getFullName(), user.getRole());
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        return UserProfileResponse.from(user);
    }

    private User saveNewUser(String email, String password, String fullName, UserRole role, Club club) {
        String normalizedEmail = normalizeEmail(email);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Email is already registered: " + normalizedEmail);
        }
        String passwordHash = passwordEncoder.encode(password);
        return userRepository.save(new User(normalizedEmail, passwordHash, fullName.trim(), role, club));
    }
}
