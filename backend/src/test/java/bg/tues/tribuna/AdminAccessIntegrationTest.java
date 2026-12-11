package bg.tues.tribuna;

import bg.tues.tribuna.auth.AdminBootstrap;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRole;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminAccessIntegrationTest extends ApiTestSupport {

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private Validator validator;

    @Test
    void bootstrapCreatesAnAdminWhoCanLogIn() throws Exception {
        String email = newEmail();

        bootstrap(email, PASSWORD);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void bootstrapTwiceCreatesOneAdmin() {
        String email = newEmail();
        long before = userRepository.count();

        bootstrap(email, PASSWORD);
        bootstrap(email, PASSWORD);

        assertThat(userRepository.count()).isEqualTo(before + 1);
    }

    @Test
    void blankBootstrapConfigCreatesNothing() {
        long before = userRepository.count();

        bootstrap("", "");

        assertThat(userRepository.count()).isEqualTo(before);
    }

    @Test
    void bootstrapWithOnlyOneValueFails() {
        assertThatThrownBy(() -> bootstrap(newEmail(), "")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> bootstrap("", PASSWORD)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void bootstrapOnAFansEmailFails() {
        User fan = newFan();

        assertThatThrownBy(() -> bootstrap(fan.getEmail(), PASSWORD)).isInstanceOf(IllegalStateException.class);

        assertThat(userRepository.findById(fan.getId()).orElseThrow().getRole()).isEqualTo(UserRole.FAN);
    }

    @Test
    void adminCreatesAnOrganizerForAClub() throws Exception {
        Long clubId = newClub().getId();

        createOrganizer(bearer(newUser(UserRole.ADMIN, null)), clubId)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ORGANIZER"));
    }

    @Test
    void fanCannotCreateUsers() throws Exception {
        createOrganizer(bearer(newFan()), newClub().getId()).andExpect(status().isForbidden());
    }

    @Test
    void organizerWithoutClubIsRejected() throws Exception {
        createOrganizer(bearer(newUser(UserRole.ADMIN, null)), null).andExpect(status().isBadRequest());
    }

    private ResultActions createOrganizer(String token, Long clubId) throws Exception {
        return mockMvc.perform(post("/api/auth/users")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"%s","fullName":"Organizer","role":"ORGANIZER","clubId":%s}
                        """.formatted(newEmail(), PASSWORD, clubId)));
    }

    private void bootstrap(String email, String password) {
        new AdminBootstrap(userRepository, passwordEncoder, validator, email, password)
                .run(new DefaultApplicationArguments());
    }

    private static String newEmail() {
        return unique() + "@tribuna.bg";
    }
}
