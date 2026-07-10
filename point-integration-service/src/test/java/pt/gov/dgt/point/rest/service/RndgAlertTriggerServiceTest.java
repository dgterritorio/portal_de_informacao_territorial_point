package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.entity.UserAlert;
import pt.gov.dgt.point.rest.entity.UserProfile;
import pt.gov.dgt.point.rest.repository.RndgCatalogEntryRepository;
import pt.gov.dgt.point.rest.repository.UserAlertRepository;
import pt.gov.dgt.point.rest.repository.UserProfileRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link RndgAlertTriggerService}.
 * Focuses on WMS URL handling in notification generation.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("RndgAlertTriggerService Tests")
class RndgAlertTriggerServiceTest {

    @Mock
    private UserAlertRepository userAlertRepository;

    @Mock
    private AlertNotificationService alertNotificationService;

    @Mock
    private RndgCatalogEntryRepository catalogEntryRepository;

    @Mock
    private UserProfileRepository userProfileRepository;

    @Mock
    private RndgTemplateService rndgTemplateService;

    private RndgAlertTriggerService service;

    @BeforeEach
    void setUp() {
        service = new RndgAlertTriggerService(
                userAlertRepository,
                alertNotificationService,
                catalogEntryRepository,
                userProfileRepository,
                rndgTemplateService
        );
        ReflectionTestUtils.setField(service, "frontendBaseUrl", "https://point.dgterritorio.gov.pt");
    }

    @Nested
    @DisplayName("sendNotification with WMS URL")
    class SendNotificationWithWmsUrlTests {

        @Test
        @DisplayName("should include mapUrl in template model when entry has WMS URL")
        void shouldIncludeMapUrlWhenWmsUrlPresent() {
            // Given
            UserAlert alert = createTestAlert();
            RndgCatalogEntry entry = createTestEntryWithWmsUrl();
            UserProfile profile = createTestProfile();

            when(rndgTemplateService.render(any(), any(), any())).thenReturn("rendered content");

            // When
            ReflectionTestUtils.invokeMethod(service, "sendNotification", alert, entry, "pt");

            // Then
            @SuppressWarnings("unchecked")
            ArgumentCaptor<Map<String, Object>> modelCaptor = ArgumentCaptor.forClass(Map.class);
            verify(rndgTemplateService).render(any(), eq("record_update"), modelCaptor.capture());

            Map<String, Object> model = modelCaptor.getValue();
            assertThat(model).containsKey("mapUrl");
            // The WMS URL query parameters (= and &) must be encoded when passed as a query parameter value
            // but the URL structure characters (://, /) are preserved
            assertThat(model.get("mapUrl")).isEqualTo("https://point.dgterritorio.gov.pt/mapa?bWmsUrl=https://example.com/wms?service%3DWMS%26request%3DGetCapabilities");
        }

        @Test
        @DisplayName("should not include mapUrl in template model when entry has no WMS URL")
        void shouldNotIncludeMapUrlWhenNoWmsUrl() {
            // Given
            UserAlert alert = createTestAlert();
            RndgCatalogEntry entry = createTestEntryWithoutWmsUrl();

            when(rndgTemplateService.render(any(), any(), any())).thenReturn("rendered content");

            // When
            ReflectionTestUtils.invokeMethod(service, "sendNotification", alert, entry, "pt");

            // Then
            @SuppressWarnings("unchecked")
            ArgumentCaptor<Map<String, Object>> modelCaptor = ArgumentCaptor.forClass(Map.class);
            verify(rndgTemplateService).render(any(), eq("record_update"), modelCaptor.capture());

            Map<String, Object> model = modelCaptor.getValue();
            assertThat(model).doesNotContainKey("mapUrl");
        }

        @Test
        @DisplayName("should not include mapUrl when WMS URL is blank")
        void shouldNotIncludeMapUrlWhenWmsUrlBlank() {
            // Given
            UserAlert alert = createTestAlert();
            RndgCatalogEntry entry = createTestEntryWithBlankWmsUrl();

            when(rndgTemplateService.render(any(), any(), any())).thenReturn("rendered content");

            // When
            ReflectionTestUtils.invokeMethod(service, "sendNotification", alert, entry, "pt");

            // Then
            @SuppressWarnings("unchecked")
            ArgumentCaptor<Map<String, Object>> modelCaptor = ArgumentCaptor.forClass(Map.class);
            verify(rndgTemplateService).render(any(), eq("record_update"), modelCaptor.capture());

            Map<String, Object> model = modelCaptor.getValue();
            assertThat(model).doesNotContainKey("mapUrl");
        }

        @Test
        @DisplayName("should properly encode WMS URL in mapUrl")
        void shouldProperlyEncodeWmsUrl() {
            // Given
            UserAlert alert = createTestAlert();
            RndgCatalogEntry entry = RndgCatalogEntry.builder()
                    .uuid("test-uuid")
                    .changeDate(LocalDate.now())
                    .title("Test Entry")
                    .wmsUrl("https://example.com/wms?service=WMS&request=GetCapabilities&version=1.3.0")
                    .build();

            when(rndgTemplateService.render(any(), any(), any())).thenReturn("rendered content");

            // When
            ReflectionTestUtils.invokeMethod(service, "sendNotification", alert, entry, "pt");

            // Then
            @SuppressWarnings("unchecked")
            ArgumentCaptor<Map<String, Object>> modelCaptor = ArgumentCaptor.forClass(Map.class);
            verify(rndgTemplateService).render(any(), eq("record_update"), modelCaptor.capture());

            Map<String, Object> model = modelCaptor.getValue();
            assertThat(model).containsKey("mapUrl");
            String mapUrl = (String) model.get("mapUrl");
            assertThat(mapUrl).startsWith("https://point.dgterritorio.gov.pt/mapa?bWmsUrl=");
            assertThat(mapUrl).contains("service%3DWMS"); // URL encoded
        }
    }

    // ── Helper methods ────────────────────────────────────────────────────────

    private UserAlert createTestAlert() {
        UserAlert alert = new UserAlert();
        alert.setId(1L);
        alert.setUserId("user-123");
        alert.setName("Test Alert");
        alert.setRndgEntryUuid("test-uuid");
        alert.setNotificationChannels("IN_APP");
        return alert;
    }

    private RndgCatalogEntry createTestEntryWithWmsUrl() {
        return RndgCatalogEntry.builder()
                .uuid("test-uuid")
                .changeDate(LocalDate.now())
                .title("Test Entry with WMS")
                .orgName("Test Organization")
                .snigUrl("https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/test-uuid")
                .wmsUrl("https://example.com/wms?service=WMS&request=GetCapabilities")
                .build();
    }

    private RndgCatalogEntry createTestEntryWithoutWmsUrl() {
        return RndgCatalogEntry.builder()
                .uuid("test-uuid-no-wms")
                .changeDate(LocalDate.now())
                .title("Test Entry without WMS")
                .orgName("Test Organization")
                .snigUrl("https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/test-uuid-no-wms")
                .build();
    }

    private RndgCatalogEntry createTestEntryWithBlankWmsUrl() {
        return RndgCatalogEntry.builder()
                .uuid("test-uuid-blank-wms")
                .changeDate(LocalDate.now())
                .title("Test Entry with blank WMS")
                .orgName("Test Organization")
                .snigUrl("https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/test-uuid-blank-wms")
                .wmsUrl("   ") // blank
                .build();
    }

    private UserProfile createTestProfile() {
        UserProfile profile = new UserProfile();
        profile.setUserId("user-123");
        profile.setPreferredLanguage("pt");
        return profile;
    }
}