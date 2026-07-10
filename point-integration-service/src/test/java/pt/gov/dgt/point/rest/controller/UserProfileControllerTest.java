package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.UserProfileDto;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.KeycloakUserManagementService;
import pt.gov.dgt.point.rest.service.UserProfileService;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for UserProfileController.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = UserProfileController.class)
@DisplayName("UserProfileController Tests")
class UserProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private UserProfileService userProfileService;

    @MockitoBean
    private KeycloakUserManagementService userManagementService;

    @MockitoBean
    private pt.gov.dgt.point.rest.service.PhoneOtpService phoneOtpService;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private UserProfileDto testProfileDto;
    private final String testUserId = "aaaa-bbbb-cccc-1111";

    @BeforeEach
    void setUp() {
        // Configure interceptor mocks to allow requests to proceed
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        testProfileDto = UserProfileDto.builder()
                .id(1L)
                .userId(testUserId)
                .preferredLanguage("pt")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }

    /**
     * Helper method to create JWT authentication for tests.
     * Sets the sub claim (Keycloak internal user UUID) used by extractUserId().
     */
    private RequestPostProcessor jwtAuth(String userId) {
        return jwt().jwt(jwt -> jwt
                .claim("preferred_username", userId)
                .claim("sub", userId)
        );
    }

    @Test
    @DisplayName("Should get user profile successfully")
    void shouldGetUserProfileSuccessfully() throws Exception {
        // Given
        when(userProfileService.getUserProfile(testUserId))
                .thenReturn(testProfileDto);

        // When & Then
        mockMvc.perform(get("/api/user/profile")
                        .with(jwtAuth(testUserId)))
                .andDo(print())
                .andExpect(status().isOk());

        // Verify the service was called
        verify(userProfileService, times(1)).getUserProfile(testUserId);
    }

    @Test
    @DisplayName("Should update user profile successfully")
    void shouldUpdateUserProfileSuccessfully() throws Exception {
        // Given
        UserProfileDto updatedProfile = UserProfileDto.builder()
                .id(1L)
                .userId(testUserId)
                .preferredLanguage("en")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        when(userProfileService.updateUserProfile(eq(testUserId), eq("en"), eq(null)))
                .thenReturn(updatedProfile);

        UserProfileController.UpdateProfileRequest request =
                new UserProfileController.UpdateProfileRequest("en", null);

        // When & Then
        mockMvc.perform(put("/api/user/profile")
                        .with(csrf())
                        .with(jwtAuth(testUserId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.preferredLanguage").value("en"));

        verify(userProfileService, times(1)).updateUserProfile(testUserId, "en", null);
    }

    @Test
    @DisplayName("Should handle different language preferences")
    void shouldHandleDifferentLanguagePreferences() throws Exception {
        // Given
        String[] languages = {"pt", "en", "fr", "es"};

        for (String lang : languages) {
            UserProfileDto profile = UserProfileDto.builder()
                    .id(1L)
                    .userId(testUserId)
                    .preferredLanguage(lang)
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();

            when(userProfileService.updateUserProfile(eq(testUserId), eq(lang), eq(null)))
                    .thenReturn(profile);

            UserProfileController.UpdateProfileRequest request =
                    new UserProfileController.UpdateProfileRequest(lang, null);

            // When & Then
            mockMvc.perform(put("/api/user/profile")
                            .with(csrf())
                            .with(jwtAuth(testUserId))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.preferredLanguage").value(lang));
        }

        verify(userProfileService, times(languages.length))
                .updateUserProfile(eq(testUserId), anyString(), eq(null));
    }

    @Test
    @DisplayName("Should extract user ID from JWT sub claim")
    void shouldExtractUserIdFromJwtToken() throws Exception {
        // Given
        String userId = "bbbb-cccc-dddd-2222";
        UserProfileDto profile = UserProfileDto.builder()
                .id(2L)
                .userId(userId)
                .preferredLanguage("pt")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        when(userProfileService.getUserProfile(userId))
                .thenReturn(profile);

        // When & Then
        mockMvc.perform(get("/api/user/profile")
                        .with(jwtAuth(userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(userId));

        verify(userProfileService, times(1)).getUserProfile(userId);
    }

    @Test
    @DisplayName("Should return profile with all fields populated")
    void shouldReturnProfileWithAllFieldsPopulated() throws Exception {
        // Given
        LocalDateTime now = LocalDateTime.now();
        UserProfileDto completeProfile = UserProfileDto.builder()
                .id(1L)
                .userId(testUserId)
                .preferredLanguage("pt")
                .createdAt(now)
                .updatedAt(now)
                .build();

        when(userProfileService.getUserProfile(testUserId))
                .thenReturn(completeProfile);

        // When & Then
        mockMvc.perform(get("/api/user/profile")
                        .with(jwtAuth(testUserId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.userId").exists())
                .andExpect(jsonPath("$.preferredLanguage").exists())
                .andExpect(jsonPath("$.createdAt").exists())
                .andExpect(jsonPath("$.updatedAt").exists());
    }

    @Test
    @DisplayName("Should handle update with same language")
    void shouldHandleUpdateWithSameLanguage() throws Exception {
        // Given
        when(userProfileService.updateUserProfile(eq(testUserId), eq("pt"), eq(null)))
                .thenReturn(testProfileDto);

        UserProfileController.UpdateProfileRequest request =
                new UserProfileController.UpdateProfileRequest("pt", null);

        // When & Then
        mockMvc.perform(put("/api/user/profile")
                        .with(csrf())
                        .with(jwtAuth(testUserId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferredLanguage").value("pt"));

        verify(userProfileService, times(1)).updateUserProfile(testUserId, "pt", null);
    }

    @Test
    @DisplayName("Should validate request body for update")
    void shouldValidateRequestBodyForUpdate() throws Exception {
        // Given
        when(userProfileService.updateUserProfile(eq(testUserId), eq(null), eq(null)))
                .thenReturn(testProfileDto);

        // When & Then - Empty body should pass with null language, service handles it
        mockMvc.perform(put("/api/user/profile")
                        .with(csrf())
                        .with(jwtAuth(testUserId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk());

        verify(userProfileService, times(1)).updateUserProfile(eq(testUserId), eq(null), eq(null));
    }

    @Test
    @DisplayName("Should update dashboard config successfully")
    void shouldUpdateDashboardConfigSuccessfully() throws Exception {
        // Given
        String dashboardJson = "{\"slots\":[{\"id\":\"abc\",\"indicatorId\":510}],\"activeSlotId\":\"abc\"}";
        UserProfileDto updatedProfile = UserProfileDto.builder()
                .id(1L)
                .userId(testUserId)
                .preferredLanguage("pt")
                .dashboardConfig(dashboardJson)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        when(userProfileService.updateUserProfile(eq(testUserId), eq(null), eq(dashboardJson)))
                .thenReturn(updatedProfile);

        UserProfileController.UpdateProfileRequest request =
                new UserProfileController.UpdateProfileRequest(null, dashboardJson);

        // When & Then
        mockMvc.perform(put("/api/user/profile")
                        .with(csrf())
                        .with(jwtAuth(testUserId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dashboardConfig").value(dashboardJson));

        verify(userProfileService, times(1)).updateUserProfile(testUserId, null, dashboardJson);
    }

    @Test
    @DisplayName("Should handle multiple users concurrently")
    void shouldHandleMultipleUsersConcurrently() throws Exception {
        // Given
        String[] userIds = {"aaaa-0001", "bbbb-0002", "cccc-0003"};

        for (String userId : userIds) {
            UserProfileDto profile = UserProfileDto.builder()
                    .id(1L)
                    .userId(userId)
                    .preferredLanguage("pt")
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();

            when(userProfileService.getUserProfile(userId))
                    .thenReturn(profile);

            // When & Then
            mockMvc.perform(get("/api/user/profile")
                            .with(jwtAuth(userId)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.userId").value(userId));
        }

        verify(userProfileService, times(userIds.length)).getUserProfile(anyString());
    }
}

