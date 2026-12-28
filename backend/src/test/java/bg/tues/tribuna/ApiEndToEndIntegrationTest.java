package bg.tues.tribuna;

import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRepository;
import bg.tues.tribuna.auth.UserRole;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiEndToEndIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void fullTicketingFlowAndRoleEnforcement() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String adminEmail = "admin-" + suffix + "@tribuna.bg";
        String fanEmail = "fan-" + suffix + "@tribuna.bg";
        String password = "StrongPassword123";

        userRepository.save(new User(adminEmail, passwordEncoder.encode(password), "Admin User", UserRole.ADMIN, null));

        // 1. Register fan and login both users for JWTs
        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s","fullName":"Fan User"}
                                """.formatted(fanEmail, password)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("FAN"))
                .andReturn();
        String fanToken = readJson(registerResult).get("token").asText();

        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(adminEmail, password)))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = readJson(adminLogin).get("token").asText();

        // 2. Fan must be blocked from admin endpoint (403)
        mockMvc.perform(post("/api/clubs")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"slug":"blocked-%s","name":"Blocked-%s","city":"Sofia","league":1}
                                """.formatted(suffix, suffix)))
                .andExpect(status().isForbidden());

        // 3. Admin creates home & away clubs
        Long homeClubId = readJson(mockMvc.perform(post("/api/clubs")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"slug":"cska-%s","name":"CSKA-%s","city":"Sofia","league":1}
                                """.formatted(suffix, suffix)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        Long awayClubId = readJson(mockMvc.perform(post("/api/clubs")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"slug":"levski-%s","name":"Levski-%s","city":"Sofia","league":2}
                                """.formatted(suffix, suffix)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        // 4. Admin uploads stadium JSON layout (1 regular seat + 1 VIP seat)
        Long stadiumId = readJson(mockMvc.perform(post("/api/stadiums")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "clubId": %d,
                                  "slug": "armia-%s",
                                  "name": "Balgarska Armia %s",
                                  "city": "Sofia",
                                  "sectors": [
                                    {
                                      "code": "A",
                                      "name": "Sector A",
                                      "basePrice": 20.00,
                                      "blocks": [
                                        {"code": "A1", "seats": [[1, 1, 1]]},
                                        {"code": "VIP1", "vip": true, "seats": [[1, 1, 1]]}
                                      ]
                                    }
                                  ]
                                }
                                """.formatted(homeClubId, suffix, suffix)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.capacity").value(2))
                .andReturn()).get("id").asLong();

        // 5. Admin creates match
        String kickoff = Instant.now().plusSeconds(86_400).toString();
        Long matchId = readJson(mockMvc.perform(post("/api/matches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "stadiumId": %d,
                                  "homeClubId": %d,
                                  "awayClubId": %d,
                                  "kickoffAt": "%s",
                                  "status": "ON_SALE"
                                }
                                """.formatted(stadiumId, homeClubId, awayClubId, kickoff)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        // 6. List match seats and pick the VIP seat (price 30.00 = 20 * 1.5)
        JsonNode seats = readJson(mockMvc.perform(get("/api/matches/{id}/seats", matchId))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(seats.size()).isEqualTo(2);

        Long vipMatchSeatId = null;
        for (JsonNode seat : seats) {
            if ("VIP1".equals(seat.get("blockCode").asText())) {
                vipMatchSeatId = seat.get("id").asLong();
                assertThat(seat.get("price").decimalValue()).isEqualByComparingTo("30.00");
            }
        }
        assertThat(vipMatchSeatId).isNotNull();

        // 7. Fan holds the VIP seat and checks out
        mockMvc.perform(post("/api/matches/{matchId}/holds", matchId)
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"matchSeatId": %d}
                                """.formatted(vipMatchSeatId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HELD"));

        JsonNode order = readJson(mockMvc.perform(post("/api/orders/checkout")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"matchId": %d, "matchSeatIds": [%d]}
                                """.formatted(matchId, vipMatchSeatId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.totalAmount").value(30.0))
                .andReturn());

        String qrCode = order.get("tickets").get(0).get("qrCode").asText();
        assertThat(qrCode).startsWith("TRB-" + matchId + "-");

        // 8. Admin checks in ticket once (200), second check-in fails (409)
        mockMvc.perform(post("/api/tickets/check-in")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"qrCode": "%s"}
                                """.formatted(qrCode)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkedIn").value(true));

        mockMvc.perform(post("/api/tickets/check-in")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"qrCode": "%s"}
                                """.formatted(qrCode)))
                .andExpect(status().isConflict());

        // 9. Admin views match stats
        mockMvc.perform(get("/api/stats/matches/{matchId}", matchId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSeats").value(2))
                .andExpect(jsonPath("$.soldSeats").value(1))
                .andExpect(jsonPath("$.freeSeats").value(1))
                .andExpect(jsonPath("$.checkedInTickets").value(1))
                .andExpect(jsonPath("$.revenue").value(30.0));

        // 10. Fan blocked from stats endpoint (403)
        mockMvc.perform(get("/api/stats/matches/{matchId}", matchId)
                        .header("Authorization", "Bearer " + fanToken))
                .andExpect(status().isForbidden());
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
