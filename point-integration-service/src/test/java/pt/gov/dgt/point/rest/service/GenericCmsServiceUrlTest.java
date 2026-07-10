package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import pt.gov.dgt.point.rest.entity.CmsSlot;
import pt.gov.dgt.point.rest.entity.CmsSource;
import pt.gov.dgt.point.rest.repository.CmsSlotRepository;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Verifies that {@link GenericCmsService} constructs correct Drupal JSON:API URLs
 * via {@code UriComponentsBuilder} for all supported slot configurations.
 * <p>
 * Uses {@link ArgumentCaptor} to capture URLs passed to {@link RestTemplate} and
 * asserts their contents without depending on query-param order.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("GenericCmsService URL Construction Tests")
class GenericCmsServiceUrlTest {

    private static final String BASE_URL                   = "http://drupal.test/jsonapi";
    private static final String BASE_URL_TRAILING_SLASH    = "http://drupal.test/jsonapi/";
    private static final String SLOT_ID_FAQ                = "faq-url-test";
    private static final String SLOT_ID_BIO                = "bio-url-test";
    private static final String SLOT_ID_FAQ_NO_IMG         = "faq-no-img";
    private static final String SLOT_ID_FAQ_TRAILING       = "faq-trailing";
    private static final String SLOT_ID_FAQ_FILTERED       = "faq-filtered";
    private static final String CONTENT_TYPE_FAQ           = "node/faq";
    private static final String CONTENT_TYPE_BIO           = "node/biografia";
    private static final String SORT_WEIGHT                = "field_weight";
    private static final String SORT_ORDER                 = "field_ordenacao";
    private static final String ITEM_ID                    = "item-uuid-abc123";

    @Mock  private CmsSlotRepository slotRepository;
    @Mock  private RestTemplate      restTemplate;
    @Spy   private ObjectMapper      objectMapper = new ObjectMapper();
    @Mock  private TranslationPort   translationPort;

    @InjectMocks
    private GenericCmsService cmsService;

    private CmsSource standardSource;
    private CmsSource trailingSlashSource;

    @BeforeEach
    void setUp() {
        // @InjectMocks cannot inject Optional<StringRedisTemplate> via constructor — override here.
        ReflectionTestUtils.setField(cmsService, "redisTemplate", Optional.empty());

        standardSource = CmsSource.builder()
                .id(UUID.fromString("a0000000-0000-0000-0000-000000000001"))
                .name("Test Drupal")
                .type(CmsSource.CmsSourceType.DRUPAL_JSONAPI)
                .baseUrl(BASE_URL)
                .authType(CmsSource.AuthType.NONE)
                .enabled(true)
                .build();

        trailingSlashSource = CmsSource.builder()
                .id(UUID.fromString("a0000000-0000-0000-0000-000000000002"))
                .name("Test Drupal Trailing")
                .type(CmsSource.CmsSourceType.DRUPAL_JSONAPI)
                .baseUrl(BASE_URL_TRAILING_SLASH)
                .authType(CmsSource.AuthType.NONE)
                .enabled(true)
                .build();
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private Map<String, Object> emptyDataResponse() {
        return Map.of("data", List.of());
    }

    private CmsSlot faqSlotWithImage(CmsSource source) {
        return CmsSlot.builder()
                .id(UUID.fromString("b0000000-0000-0000-0000-000000000001"))
                .slotId(SLOT_ID_FAQ)
                .label("FAQ with image")
                .source(source)
                .contentType(CONTENT_TYPE_FAQ)
                .fieldMapping(Map.of(
                        "question", Map.of("source", "attributes.title",             "type", "text"),
                        "answer",   Map.of("source", "attributes.field_answer.value", "type", "html"),
                        "image",    Map.of("source", "relationships.field_image",    "type", "image")
                ))
                .sortParam(SORT_WEIGHT)
                .filterPublished(true)
                .cacheTtlSeconds(0)
                .langcodeStrategy(null)          // passthrough — uses request lang
                .rendererHint("generic-list")
                .enabled(true)
                .build();
    }

    private CmsSlot bioSlotNoneStrategy() {
        return CmsSlot.builder()
                .id(UUID.fromString("b0000000-0000-0000-0000-000000000002"))
                .slotId(SLOT_ID_BIO)
                .label("Biographies (und content)")
                .source(standardSource)
                .contentType(CONTENT_TYPE_BIO)
                .fieldMapping(Map.of(
                        "title", Map.of("source", "attributes.title",           "type", "text"),
                        "order", Map.of("source", "attributes.field_ordenacao", "type", "integer")
                ))
                .sortParam(SORT_ORDER)
                .filterPublished(true)
                .cacheTtlSeconds(0)
                .langcodeStrategy("none")        // language-neutral — must NOT add filter[langcode]
                .rendererHint("generic-list")
                .enabled(true)
                .build();
    }

    private CmsSlot faqSlotNoImage() {
        return CmsSlot.builder()
                .id(UUID.fromString("b0000000-0000-0000-0000-000000000003"))
                .slotId(SLOT_ID_FAQ_NO_IMG)
                .label("FAQ without image")
                .source(standardSource)
                .contentType(CONTENT_TYPE_FAQ)
                .fieldMapping(Map.of(
                        "question", Map.of("source", "attributes.title", "type", "text")
                ))
                .sortParam(null)
                .filterPublished(false)
                .cacheTtlSeconds(0)
                .langcodeStrategy(null)
                .rendererHint("accordion")
                .enabled(true)
                .build();
    }

    // ── fetchFromSource URL tests ─────────────────────────────────────────────

    @Test
    @DisplayName("fetchFromSource includes sort, published filter, langcode, pagination and image include")
    void fetchFromSourceIncludesAllParams() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ))
                .thenReturn(Optional.of(faqSlotWithImage(standardSource)));
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenReturn(emptyDataResponse());

        cmsService.fetchSlot(SLOT_ID_FAQ, "pt", 1, 10);   // page=1, size=10 → offset=10

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .contains("http://drupal.test/jsonapi/node/faq")
                .contains("sort=" + SORT_WEIGHT)
                .contains("filter[status]=1")
                .contains("filter[langcode]=pt")
                .contains("page[offset]=10")
                .contains("page[limit]=10")
                .contains("include=field_image");
    }

    @Test
    @DisplayName("fetchFromSource with langcodeStrategy=none omits filter[langcode] entirely")
    void fetchFromSourceWithNoneStrategyOmitsLangcode() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_BIO))
                .thenReturn(Optional.of(bioSlotNoneStrategy()));
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenReturn(emptyDataResponse());

        cmsService.fetchSlot(SLOT_ID_BIO, "pt", 0, 20);

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .contains("http://drupal.test/jsonapi/node/biografia")
                .contains("sort=" + SORT_ORDER)
                .contains("filter[status]=1")
                .contains("page[offset]=0")
                .contains("page[limit]=20")
                .doesNotContain("filter[langcode]");
    }

    // ── fetchSlotItem URL tests ───────────────────────────────────────────────

    @Test
    @DisplayName("fetchSlotItem with image mapping appends include and filter[langcode] params")
    void fetchSlotItemWithImageInclude() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ))
                .thenReturn(Optional.of(faqSlotWithImage(standardSource)));
        when(restTemplate.getForObject(anyString(), eq(Map.class))).thenReturn(null);

        cmsService.fetchSlotItem(SLOT_ID_FAQ, ITEM_ID, "pt");

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .contains("http://drupal.test/jsonapi/node/faq/" + ITEM_ID)
                .contains("include=field_image")
                .contains("filter[langcode]=pt");
    }

    @Test
    @DisplayName("fetchSlotItem without image mapping omits include param")
    void fetchSlotItemWithoutImageInclude() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ_NO_IMG))
                .thenReturn(Optional.of(faqSlotNoImage()));
        when(restTemplate.getForObject(anyString(), eq(Map.class))).thenReturn(null);

        cmsService.fetchSlotItem(SLOT_ID_FAQ_NO_IMG, ITEM_ID, "en");

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .contains("http://drupal.test/jsonapi/node/faq/" + ITEM_ID)
                .contains("filter[langcode]=en")
                .doesNotContain("include=");
    }

    // ── Diagnostic probe URL test ─────────────────────────────────────────────

    @Test
    @DisplayName("diagnostic probe URL uses page[offset]=0 and page[limit]=1 with no filters")
    void diagnosticProbeUrlIsMinimalWithNoFilters() {
        UUID slotUuid = UUID.fromString("b0000000-0000-0000-0000-000000000001");
        when(slotRepository.findById(slotUuid))
                .thenReturn(Optional.of(faqSlotWithImage(standardSource)));

        // First (main) call returns empty data to trigger the diagnostic probe.
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenReturn(emptyDataResponse())   // main query — triggers probe
                .thenReturn(emptyDataResponse());  // probe query — any response is fine

        cmsService.preview(slotUuid, 5);

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate, times(2)).getForObject(urlCaptor.capture(), eq(Map.class));
        List<String> capturedUrls = urlCaptor.getAllValues();

        String mainUrl  = capturedUrls.get(0);
        String probeUrl = capturedUrls.get(1);

        assertThat(mainUrl)
                .contains("http://drupal.test/jsonapi/node/faq")
                .contains("page[limit]=5");

        assertThat(probeUrl)
                .contains("http://drupal.test/jsonapi/node/faq")
                .contains("page[offset]=0")
                .contains("page[limit]=1")
                .doesNotContain("sort=")
                .doesNotContain("filter[status]")
                .doesNotContain("filter[langcode]");
    }

    // ── Trailing slash normalisation test ─────────────────────────────────────

    @Test
    @DisplayName("base URL with trailing slash does not produce double-slash in path")
    void baseUrlWithTrailingSlashDoesNotProduceDoubleSlash() {
        CmsSlot slot = CmsSlot.builder()
                .id(UUID.fromString("b0000000-0000-0000-0000-000000000004"))
                .slotId(SLOT_ID_FAQ_TRAILING)
                .label("FAQ Trailing Slash Source")
                .source(trailingSlashSource)
                .contentType(CONTENT_TYPE_FAQ)
                .fieldMapping(Map.of(
                        "question", Map.of("source", "attributes.title", "type", "text")
                ))
                .sortParam(SORT_WEIGHT)
                .filterPublished(true)
                .cacheTtlSeconds(0)
                .langcodeStrategy(null)
                .rendererHint("accordion")
                .enabled(true)
                .build();

        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ_TRAILING))
                .thenReturn(Optional.of(slot));
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenReturn(emptyDataResponse());

        cmsService.fetchSlot(SLOT_ID_FAQ_TRAILING, "pt", 0, 5);

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .startsWith("http://drupal.test/jsonapi/")
                .contains("/node/faq")
                .doesNotContain("//node");
    }

    // ── fetchSlotItem include-fallback tests ──────────────────────────────────

    @Test
    @DisplayName("fetchSlotItem retries without include when source returns HTTP 400")
    void fetchSlotItemRetriesWithoutIncludeOnHttp400() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ))
                .thenReturn(Optional.of(faqSlotWithImage(standardSource)));

        // First call (with include) throws 400; second call (without include) succeeds.
        Map<String, Object> successResponse = Map.of(
                "data", Map.of(
                        "id", ITEM_ID,
                        "type", "node--faq",
                        "attributes", Map.of("title", "Test FAQ")
                )
        );
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenThrow(new HttpClientErrorException(
                        HttpStatus.BAD_REQUEST,
                        "Bad Request",
                        ("{\"errors\":[{\"detail\":\"`field_image` is not a valid relationship\"}]}")
                                .getBytes(StandardCharsets.UTF_8),
                        StandardCharsets.UTF_8))
                .thenReturn(successResponse);

        var result = cmsService.fetchSlotItem(SLOT_ID_FAQ, ITEM_ID, "pt");

        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(ITEM_ID);

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate, times(2)).getForObject(urlCaptor.capture(), eq(Map.class));
        List<String> urls = urlCaptor.getAllValues();

        // First attempt includes field_image
        assertThat(urls.get(0)).contains("include=field_image");
        // Second attempt (fallback) omits include
        assertThat(urls.get(1)).doesNotContain("include=");
    }

    @Test
    @DisplayName("fetchSlotItem does not retry when slot has no image mapping")
    void fetchSlotItemNoRetryWithoutImageMapping() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ_NO_IMG))
                .thenReturn(Optional.of(faqSlotNoImage()));
        when(restTemplate.getForObject(anyString(), eq(Map.class))).thenReturn(null);

        cmsService.fetchSlotItem(SLOT_ID_FAQ_NO_IMG, ITEM_ID, "en");

        // Only one call — no include to fall back from
        verify(restTemplate, times(1)).getForObject(anyString(), eq(Map.class));
    }

    @Test
    @DisplayName("fetchSlotItem returns null when both attempts fail")
    void fetchSlotItemReturnsNullWhenBothAttemptsFail() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ))
                .thenReturn(Optional.of(faqSlotWithImage(standardSource)));

        // First call (with include) throws 400; second call (without include) also throws 400.
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenThrow(new HttpClientErrorException(HttpStatus.BAD_REQUEST))
                .thenThrow(new HttpClientErrorException(HttpStatus.BAD_REQUEST));

        var result = cmsService.fetchSlotItem(SLOT_ID_FAQ, ITEM_ID, "pt");

        assertThat(result).isNull();
        verify(restTemplate, times(2)).getForObject(anyString(), eq(Map.class));
    }

    // ── queryFilters tests ─────────────────────────────────────────────────────

    private CmsSlot faqSlotWithQueryFilters(Map<String, String> queryFilters) {
        return CmsSlot.builder()
                .id(UUID.fromString("b0000000-0000-0000-0000-000000000005"))
                .slotId(SLOT_ID_FAQ_FILTERED)
                .label("FAQ with query filters")
                .source(standardSource)
                .contentType(CONTENT_TYPE_FAQ)
                .fieldMapping(Map.of(
                        "question", Map.of("source", "attributes.title",             "type", "text"),
                        "answer",   Map.of("source", "attributes.field_answer.value", "type", "html")
                ))
                .sortParam(SORT_WEIGHT)
                .filterPublished(true)
                .cacheTtlSeconds(0)
                .langcodeStrategy(null)
                .rendererHint("generic-list")
                .queryFilters(queryFilters)
                .enabled(true)
                .build();
    }

    @Test
    @DisplayName("fetchFromSource appends queryFilters entries as query parameters")
    void fetchFromSourceAppendsQueryFilters() {
        Map<String, String> filters = new HashMap<>();
        filters.put("filter[field_tema.name]", "Paisagem");
        filters.put("filter[field_category]", "landscape");

        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ_FILTERED))
                .thenReturn(Optional.of(faqSlotWithQueryFilters(filters)));
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenReturn(emptyDataResponse());

        cmsService.fetchSlot(SLOT_ID_FAQ_FILTERED, "pt", 0, 10);

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .contains("http://drupal.test/jsonapi/node/faq")
                .contains("sort=" + SORT_WEIGHT)
                .contains("filter[status]=1")
                .contains("filter[langcode]=pt")
                .contains("filter[field_tema.name]=Paisagem")
                .contains("filter[field_category]=landscape")
                .contains("page[offset]=0")
                .contains("page[limit]=10");
    }

    @Test
    @DisplayName("fetchFromSource with empty queryFilters emits no extra query parameters")
    void fetchFromSourceWithEmptyQueryFiltersEmitsNoExtraParams() {
        when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID_FAQ_FILTERED))
                .thenReturn(Optional.of(faqSlotWithQueryFilters(new HashMap<>())));
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenReturn(emptyDataResponse());

        cmsService.fetchSlot(SLOT_ID_FAQ_FILTERED, "pt", 0, 10);

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(restTemplate).getForObject(urlCaptor.capture(), eq(Map.class));
        String url = urlCaptor.getValue();

        assertThat(url)
                .contains("http://drupal.test/jsonapi/node/faq")
                .contains("sort=" + SORT_WEIGHT)
                .contains("filter[status]=1")
                .contains("filter[langcode]=pt")
                .contains("page[offset]=0")
                .contains("page[limit]=10");

        // Verify no unexpected filter params beyond the standard ones
        assertThat(url)
                .doesNotContain("filter[field_tema.name]")
                .doesNotContain("filter[field_category]");
    }
}
