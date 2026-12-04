package com.campusride.userservice;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

import javax.crypto.SecretKey;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AdminSettingsControllerIntegrationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = org.springframework.test.web.servlet.setup.MockMvcBuilders
                .webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    @Test
    void adminCanReadAndUpdateSettings() throws Exception {
        String adminEmail = insertUser("ADMIN", false);
        String adminToken = tokenFor(adminEmail, "STUDENT");

        mockMvc.perform(get("/api/admin/settings").header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"siteName\":\"CampusRide Admin\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void settingsRequireAnAuthenticatedAdmin() throws Exception {
        String studentEmail = insertUser("STUDENT", false);
        String driverEmail = insertUser("DRIVER", true);

        mockMvc.perform(get("/api/admin/settings"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/settings").header("Authorization", bearer(tokenFor(studentEmail, "STUDENT"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/settings").header("Authorization", bearer(tokenFor(driverEmail, "DRIVER"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", bearer(tokenFor(studentEmail, "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    private String insertUser(String role, boolean driverEligible) {
        String email = role.toLowerCase() + "+" + UUID.randomUUID() + "@campusride.test";
        jdbcTemplate.update(
                "INSERT INTO users (first_name, last_name, email, password, phone_number, role, driver_eligible, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                "Test", "User", email, "password", "9999999999", role, driverEligible, LocalDateTime.now());
        return email;
    }

    private String tokenFor(String email, String activeRole) {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
        return Jwts.builder()
                .subject(email)
                .claim("activeRole", activeRole)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 86_400_000L))
                .signWith(key)
                .compact();
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
