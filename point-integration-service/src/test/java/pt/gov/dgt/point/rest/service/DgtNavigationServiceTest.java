package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit tests for {@link DgtNavigationService}, focused on the {@code absoluteUrl} resolution logic that
 * now relies on a dedicated menu base URL instead of the scrape page URL.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("DgtNavigationService")
class DgtNavigationServiceTest {

    private static final String SCRAPE_URL = "https://www.dgterritorio.gov.pt/Contactos";
    private static final String MENU_BASE_URL = "https://www.dgterritorio.gov.pt";

    @Mock
    private TranslationPort translationPort;

    private DgtNavigationService service;

    @BeforeEach
    void setUp() {
        service = new DgtNavigationService(translationPort, java.util.Optional.empty(), new ObjectMapper());
        ReflectionTestUtils.setField(service, "dgtHomeUrl", SCRAPE_URL);
        ReflectionTestUtils.setField(service, "dgtMenuBaseUrl", MENU_BASE_URL);
    }

    @Test
    @DisplayName("should prepend menu base URL to a relative href with a leading slash")
    void shouldResolveRelativeHrefWithLeadingSlash() {
        assertThat(service.absoluteUrl("/dgt")).isEqualTo("https://www.dgterritorio.gov.pt/dgt");
    }

    @Test
    @DisplayName("should prepend menu base URL and inject a slash for a relative href without one")
    void shouldResolveRelativeHrefWithoutLeadingSlash() {
        assertThat(service.absoluteUrl("atividades")).isEqualTo("https://www.dgterritorio.gov.pt/atividades");
    }

    @Test
    @DisplayName("should return absolute http hrefs unchanged")
    void shouldReturnAbsoluteHttpHrefUnchanged() {
        String external = "https://snig.dgterritorio.gov.pt/rndg/srv/por/qi";

        assertThat(service.absoluteUrl(external)).isEqualTo(external);
    }

    @Test
    @DisplayName("should return menu base URL when href is null")
    void shouldReturnMenuBaseUrlWhenHrefIsNull() {
        assertThat(service.absoluteUrl(null)).isEqualTo(MENU_BASE_URL);
    }

    @Test
    @DisplayName("should return menu base URL when href is blank")
    void shouldReturnMenuBaseUrlWhenHrefIsBlank() {
        assertThat(service.absoluteUrl("   ")).isEqualTo(MENU_BASE_URL);
    }

    @Test
    @DisplayName("should return menu base URL when href is a fragment anchor")
    void shouldReturnMenuBaseUrlWhenHrefIsFragment() {
        assertThat(service.absoluteUrl("#")).isEqualTo(MENU_BASE_URL);
    }

    @Test
    @DisplayName("should not leak the scrape page path into resolved menu links")
    void shouldNotLeakScrapePathIntoResolvedLinks() {
        String resolved = service.absoluteUrl("/dgt");

        assertThat(resolved)
                .isEqualTo("https://www.dgterritorio.gov.pt/dgt")
                .doesNotContain("/Contactos");
    }
}
