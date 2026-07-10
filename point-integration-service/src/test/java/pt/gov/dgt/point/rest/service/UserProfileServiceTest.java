package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pt.gov.dgt.point.rest.dto.UserProfileDto;
import pt.gov.dgt.point.rest.entity.UserProfile;
import pt.gov.dgt.point.rest.repository.UserProfileRepository;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * Unit tests for UserProfileService
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("UserProfileService Tests")
class UserProfileServiceTest {

    @Mock
    private UserProfileRepository userProfileRepository;

    @Mock
    private KeycloakUserManagementService keycloakUserManagementService;

    @InjectMocks
    private UserProfileService userProfileService;

    private UserProfile testProfile;
    private final String testUserId = "aaaa-bbbb-cccc-1111";
    private final LocalDateTime now = LocalDateTime.now();

    @BeforeEach
    void setUp() {
        testProfile = UserProfile.builder()
                .id(1L)
                .userId(testUserId)
                .preferredLanguage("pt")
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    @Test
    @DisplayName("Should get existing user profile")
    void shouldGetExistingUserProfile() {
        // Given
        when(userProfileRepository.findByUserId(testUserId))
                .thenReturn(Optional.of(testProfile));

        // When
        UserProfileDto result = userProfileService.getUserProfile(testUserId);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getUserId()).isEqualTo(testUserId);
        assertThat(result.getPreferredLanguage()).isEqualTo("pt");
        assertThat(result.getCreatedAt()).isEqualTo(now);
        assertThat(result.getUpdatedAt()).isEqualTo(now);

        verify(userProfileRepository, times(1)).findByUserId(testUserId);
        verify(userProfileRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should create new profile when user profile does not exist")
    void shouldCreateNewProfileWhenNotExists() {
        // Given
        String newUserId = "bbbb-cccc-dddd-2222";
        UserProfile newProfile = UserProfile.builder()
                .id(2L)
                .userId(newUserId)
                .preferredLanguage("pt")
                .createdAt(now)
                .updatedAt(now)
                .build();

        when(userProfileRepository.findByUserId(newUserId))
                .thenReturn(Optional.empty());
        when(userProfileRepository.save(any(UserProfile.class)))
                .thenReturn(newProfile);

        // When
        UserProfileDto result = userProfileService.getUserProfile(newUserId);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(2L);
        assertThat(result.getUserId()).isEqualTo(newUserId);
        assertThat(result.getPreferredLanguage()).isEqualTo("pt");

        verify(userProfileRepository, times(1)).findByUserId(newUserId);
        verify(userProfileRepository, times(1)).save(any(UserProfile.class));
    }

    @Test
    @DisplayName("Should update existing user profile")
    void shouldUpdateExistingUserProfile() {
        // Given
        UserProfile updatedProfile = UserProfile.builder()
                .id(1L)
                .userId(testUserId)
                .preferredLanguage("en")
                .createdAt(now)
                .updatedAt(now.plusMinutes(5))
                .build();

        when(userProfileRepository.findByUserId(testUserId))
                .thenReturn(Optional.of(testProfile));
        when(userProfileRepository.save(any(UserProfile.class)))
                .thenReturn(updatedProfile);

        // When
        UserProfileDto result = userProfileService.updateUserProfile(testUserId, "en", null);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getUserId()).isEqualTo(testUserId);
        assertThat(result.getPreferredLanguage()).isEqualTo("en");

        verify(userProfileRepository, times(1)).findByUserId(testUserId);
        verify(userProfileRepository, times(1)).save(any(UserProfile.class));
    }

    @Test
    @DisplayName("Should create profile when updating non-existent user")
    void shouldCreateProfileWhenUpdatingNonExistentUser() {
        // Given
        String newUserId = "cccc-dddd-eeee-3333";
        UserProfile newProfile = UserProfile.builder()
                .id(3L)
                .userId(newUserId)
                .preferredLanguage("en")
                .createdAt(now)
                .updatedAt(now)
                .build();

        when(userProfileRepository.findByUserId(newUserId))
                .thenReturn(Optional.empty());
        when(userProfileRepository.save(any(UserProfile.class)))
                .thenReturn(newProfile);

        // When
        UserProfileDto result = userProfileService.updateUserProfile(newUserId, "en", null);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(3L);
        assertThat(result.getUserId()).isEqualTo(newUserId);
        assertThat(result.getPreferredLanguage()).isEqualTo("en");

        verify(userProfileRepository, times(1)).findByUserId(newUserId);
        verify(userProfileRepository, times(1)).save(any(UserProfile.class));
    }

    @Test
    @DisplayName("Should handle different language preferences")
    void shouldHandleDifferentLanguagePreferences() {
        // Given
        String[] languages = {"pt", "en", "fr", "es"};

        for (String lang : languages) {
            UserProfile profile = UserProfile.builder()
                    .id(1L)
                    .userId(testUserId)
                    .preferredLanguage(lang)
                    .createdAt(now)
                    .updatedAt(now)
                    .build();

            when(userProfileRepository.findByUserId(testUserId))
                    .thenReturn(Optional.of(testProfile));
            when(userProfileRepository.save(any(UserProfile.class)))
                    .thenReturn(profile);

            // When
            UserProfileDto result = userProfileService.updateUserProfile(testUserId, lang, null);

            // Then
            assertThat(result.getPreferredLanguage()).isEqualTo(lang);
        }

        verify(userProfileRepository, times(languages.length)).findByUserId(testUserId);
        verify(userProfileRepository, times(languages.length)).save(any(UserProfile.class));
    }

    @Test
    @DisplayName("Should preserve user profile ID when updating")
    void shouldPreserveUserProfileIdWhenUpdating() {
        // Given
        when(userProfileRepository.findByUserId(testUserId))
                .thenReturn(Optional.of(testProfile));
        when(userProfileRepository.save(any(UserProfile.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // When
        UserProfileDto result = userProfileService.updateUserProfile(testUserId, "en", null);

        // Then
        assertThat(result.getId()).isEqualTo(testProfile.getId());
        verify(userProfileRepository, times(1)).save(argThat(profile ->
                profile.getId().equals(testProfile.getId())
        ));
    }

    @Test
    @DisplayName("Should use default language 'pt' when creating new profile")
    void shouldUseDefaultLanguageWhenCreatingNewProfile() {
        // Given
        when(userProfileRepository.findByUserId(anyString()))
                .thenReturn(Optional.empty());
        when(userProfileRepository.save(any(UserProfile.class)))
                .thenAnswer(invocation -> {
                    UserProfile profile = invocation.getArgument(0);
                    profile.setId(1L);
                    return profile;
                });

        // When
        UserProfileDto result = userProfileService.getUserProfile("dddd-eeee-ffff-4444");

        // Then
        assertThat(result.getPreferredLanguage()).isEqualTo("pt");
        verify(userProfileRepository, times(1)).save(argThat(profile ->
                "pt".equals(profile.getPreferredLanguage())
        ));
    }
}

