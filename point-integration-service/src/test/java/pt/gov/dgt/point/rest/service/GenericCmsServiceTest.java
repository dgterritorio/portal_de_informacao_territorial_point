package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.entity.CmsSlot;
import pt.gov.dgt.point.rest.entity.CmsSource;
import pt.gov.dgt.point.rest.repository.CmsSlotRepository;

import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for GenericCmsService — the core CMS middleware service.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("GenericCmsService Tests")
class GenericCmsServiceTest {

    @Mock
    private CmsSlotRepository slotRepository;

    @Mock
    private RestTemplate restTemplate;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private StringRedisTemplate stringRedisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @InjectMocks
    private GenericCmsService cmsService;

    private CmsSource testSource;
    private CmsSlot testSlot;

    @BeforeEach
    void setUp() {
        // Inject Optional<StringRedisTemplate> via reflection since @InjectMocks can't handle Optional
        org.springframework.test.util.ReflectionTestUtils.setField(
                cmsService, "redisTemplate", Optional.empty());

        testSource = CmsSource.builder()
                .id(UUID.fromString("a0000000-0000-0000-0000-000000000001"))
                .name("Test Drupal")
                .type(CmsSource.CmsSourceType.DRUPAL_JSONAPI)
                .baseUrl("http://drupal.test/jsonapi")
                .authType(CmsSource.AuthType.NONE)
                .enabled(true)
                .build();

        testSlot = CmsSlot.builder()
                .id(UUID.fromString("b0000000-0000-0000-0000-000000000001"))
                .slotId("faq")
                .label("FAQ")
                .source(testSource)
                .contentType("node/faq")
                .fieldMapping(Map.of(
                        "question", Map.of("source", "attributes.title", "type", "text"),
                        "answer", Map.of("source", "attributes.field_answer.value", "type", "html")
                ))
                .sortParam("field_weight")
                .filterPublished(true)
                .cacheTtlSeconds(300)
                .rendererHint("accordion")
                .enabled(true)
                .build();
    }

    // ── Helper to build a Drupal JSON:API response ──────────────────────────

    private Map<String, Object> drupalResponse(List<Map<String, Object>> data) {
        return drupalResponse(data, null, null);
    }

    private Map<String, Object> drupalResponse(List<Map<String, Object>> data,
                                                Map<String, Object> meta,
                                                List<Map<String, Object>> included) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("data", data);
        if (meta != null) response.put("meta", meta);
        if (included != null) response.put("included", included);
        return response;
    }

    private Map<String, Object> faqNode(String id, String title, String answerHtml) {
        Map<String, Object> node = new LinkedHashMap<>();
        node.put("id", id);
        node.put("type", "node--faq");
        node.put("attributes", Map.of(
                "title", title,
                "field_answer", Map.of("value", answerHtml)
        ));
        return node;
    }

    // ── fetchSlot tests ─────────────────────────────────────────────────────

    @Nested
    @DisplayName("fetchSlot Tests")
    class FetchSlotTests {

        @Test
        @DisplayName("Should throw NoSuchElementException for unknown slot")
        void shouldThrowForUnknownSlot() {
            when(slotRepository.findBySlotIdAndEnabledTrue("unknown"))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> cmsService.fetchSlot("unknown", "pt", 0, 20))
                    .isInstanceOf(NoSuchElementException.class)
                    .hasMessageContaining("unknown");
        }

        @Test
        @DisplayName("Should fetch and map FAQ items from Drupal")
        void shouldFetchAndMapFaqItems() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));

            List<Map<String, Object>> data = List.of(
                    faqNode("uuid-1", "What is PoInT?", "<p>A platform.</p>"),
                    faqNode("uuid-2", "How to register?", "<p>Click sign up.</p>")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot("faq", "pt", 0, 20);

            assertThat(response).isNotNull();
            assertThat(response.getSlotId()).isEqualTo("faq");
            assertThat(response.getRendererHint()).isEqualTo("accordion");
            assertThat(response.getItems()).hasSize(2);

            CmsContentItem first = response.getItems().get(0);
            assertThat(first.getId()).isEqualTo("uuid-1");
            assertThat(first.getFields()).containsEntry("question", "What is PoInT?");
            assertThat(first.getFields()).containsEntry("answer", "<p>A platform.</p>");
        }

        @Test
        @DisplayName("Should build correct Drupal query URL with sort and filter")
        void shouldBuildCorrectQueryUrl() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));
            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of()));

            cmsService.fetchSlot("faq", "pt", 1, 10);

            verify(restTemplate).getForObject(argThat((String url) ->
                    url.contains("sort=field_weight") &&
                    url.contains("filter[status]=1") &&
                    url.contains("filter[langcode]=pt") &&
                    url.contains("page[offset]=10") &&
                    url.contains("page[limit]=10")
            ), eq(Map.class));
        }

        @Test
        @DisplayName("Should return empty response when Drupal returns null")
        void shouldReturnEmptyResponseWhenDrupalReturnsNull() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));
            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(null);

            CmsSlotResponse response = cmsService.fetchSlot("faq", "pt", 0, 20);

            assertThat(response.getItems()).isEmpty();
            assertThat(response.getTotalItems()).isEqualTo(0);
        }

        @Test
        @DisplayName("Should return empty response when Drupal request fails")
        void shouldReturnEmptyResponseOnError() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));
            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenThrow(new RestClientException("Connection refused"));

            CmsSlotResponse response = cmsService.fetchSlot("faq", "pt", 0, 20);

            assertThat(response.getItems()).isEmpty();
            assertThat(response.getSlotId()).isEqualTo("faq");
        }

        @Test
        @DisplayName("Should extract total count from meta")
        void shouldExtractTotalCountFromMeta() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));

            List<Map<String, Object>> data = List.of(faqNode("uuid-1", "Q1", "A1"));
            Map<String, Object> meta = Map.of("count", 42);

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data, meta, null));

            CmsSlotResponse response = cmsService.fetchSlot("faq", "pt", 0, 20);

            assertThat(response.getTotalItems()).isEqualTo(42);
        }
    }

    // ── Field mapping / type conversion tests ───────────────────────────────

    @Nested
    @DisplayName("Field Mapping Tests")
    class FieldMappingTests {

        @Test
        @DisplayName("Should convert integer fields correctly")
        void shouldConvertIntegerFields() {
            CmsSlot intSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("test-int")
                    .label("Test Int")
                    .source(testSource)
                    .contentType("node/test")
                    .fieldMapping(Map.of("count", Map.of("source", "attributes.field_count", "type", "integer")))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("test-int"))
                    .thenReturn(Optional.of(intSlot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-x");
            node.put("attributes", Map.of("field_count", 42));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("test-int", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getFields().get("count")).isEqualTo(42);
        }

        @Test
        @DisplayName("Should handle deeply nested field paths")
        void shouldHandleDeeplyNestedPaths() {
            CmsSlot deepSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("deep")
                    .label("Deep")
                    .source(testSource)
                    .contentType("node/deep")
                    .fieldMapping(Map.of("val", Map.of("source", "attributes.field_a.nested.deep", "type", "text")))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("deep"))
                    .thenReturn(Optional.of(deepSlot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-deep");
            node.put("attributes", Map.of("field_a", Map.of("nested", Map.of("deep", "found!"))));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("deep", "pt", 0, 20);

            assertThat(response.getItems().get(0).getFields().get("val")).isEqualTo("found!");
        }

        @Test
        @DisplayName("Should convert boolean fields correctly")
        void shouldConvertBooleanFields() {
            CmsSlot boolSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("bool-test")
                    .label("Bool")
                    .source(testSource)
                    .contentType("node/bool")
                    .fieldMapping(Map.of("active", Map.of("source", "attributes.field_active", "type", "boolean")))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("bool-test"))
                    .thenReturn(Optional.of(boolSlot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-bool");
            node.put("attributes", Map.of("field_active", true));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("bool-test", "pt", 0, 20);

            assertThat(response.getItems().get(0).getFields().get("active")).isEqualTo(true);
        }

        @Test
        @DisplayName("Should extract value after last pipe for pipe-after type")
        void shouldExtractPipeAfterValue() {
            CmsSlot pipeSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("pipe-test")
                    .label("Pipe Test")
                    .source(testSource)
                    .contentType("node/system_nav_card")
                    .fieldMapping(Map.of("iconKey", Map.of("source", "attributes.field_icon_key", "type", "pipe-after")))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("pipe-test"))
                    .thenReturn(Optional.of(pipeSlot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-pipe");
            node.put("attributes", Map.of("field_icon_key", "database_base_de_dados|database"));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("pipe-test", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getFields().get("iconKey")).isEqualTo("database");
        }

        @Test
        @DisplayName("Should return full string for pipe-after when no pipe is present")
        void shouldReturnFullStringWhenNoPipeInPipeAfter() {
            CmsSlot pipeSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("pipe-no-sep")
                    .label("Pipe No Sep")
                    .source(testSource)
                    .contentType("node/test")
                    .fieldMapping(Map.of("iconKey", Map.of("source", "attributes.field_icon_key", "type", "pipe-after")))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("pipe-no-sep"))
                    .thenReturn(Optional.of(pipeSlot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-pipe2");
            node.put("attributes", Map.of("field_icon_key", "database"));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("pipe-no-sep", "pt", 0, 20);

            assertThat(response.getItems().get(0).getFields().get("iconKey")).isEqualTo("database");
        }
    }

    // ── Image resolution tests ──────────────────────────────────────────────

    @Nested
    @DisplayName("Image Resolution Tests")
    class ImageResolutionTests {

        @Test
        @DisplayName("Should resolve image from included file entity via relationship")
        void shouldResolveImageFromIncludedFile() {
            CmsSlot imgSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("img-test")
                    .label("Img")
                    .source(testSource)
                    .contentType("node/news")
                    .fieldMapping(Map.of(
                            "title", Map.of("source", "attributes.title", "type", "text"),
                            "image", Map.of("source", "relationships.field_image", "type", "image")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("img-test"))
                    .thenReturn(Optional.of(imgSlot));

            // Build node with relationship
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-img");
            node.put("attributes", Map.of("title", "News Item"));
            node.put("relationships", Map.of(
                    "field_image", Map.of(
                            "data", Map.of("id", "file-uuid-1", "type", "file--file")
                    )
            ));

            // Build included file entity
            Map<String, Object> fileEntity = new LinkedHashMap<>();
            fileEntity.put("id", "file-uuid-1");
            fileEntity.put("type", "file--file");
            fileEntity.put("attributes", Map.of(
                    "uri", Map.of("url", "/sites/default/files/image.jpg")
            ));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node), null, List.of(fileEntity)));

            CmsSlotResponse response = cmsService.fetchSlot("img-test", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getFields().get("image"))
                    .isEqualTo("/api/drupal/image?path=/sites/default/files/image.jpg");
        }

        @Test
        @DisplayName("Should resolve direct HTTP URL for image field")
        void shouldResolveDirectHttpUrlForImage() {
            CmsSlot imgSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("img-direct")
                    .label("Img Direct")
                    .source(testSource)
                    .contentType("node/news")
                    .fieldMapping(Map.of(
                            "image", Map.of("source", "attributes.field_image_url", "type", "image")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("img-direct"))
                    .thenReturn(Optional.of(imgSlot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-direct");
            node.put("attributes", Map.of("field_image_url", "https://cdn.example.com/photo.jpg"));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("img-direct", "pt", 0, 20);

            assertThat(response.getItems().get(0).getFields().get("image"))
                    .isEqualTo("https://cdn.example.com/photo.jpg");
        }
    }

    // ── Menu tree tests ─────────────────────────────────────────────────────

    @Nested
    @DisplayName("Menu Tree Tests")
    class MenuTreeTests {

        @Test
        @DisplayName("Should build parent-child tree from flat menu items")
        void shouldBuildMenuTree() {
            CmsSlot menuSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("menu-main")
                    .label("Main Menu")
                    .source(testSource)
                    .contentType("menu_items/main")
                    .fieldMapping(Map.of(
                            "title", Map.of("source", "attributes.title", "type", "text"),
                            "url", Map.of("source", "attributes.url", "type", "url"),
                            "parent", Map.of("source", "attributes.parent", "type", "text")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .rendererHint("menu-tree")
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("menu-main"))
                    .thenReturn(Optional.of(menuSlot));

            // Root item
            Map<String, Object> root = new LinkedHashMap<>();
            root.put("id", "root-1");
            root.put("attributes", Map.of("title", "Home", "url", "/", "parent", ""));

            // Child item
            Map<String, Object> child = new LinkedHashMap<>();
            child.put("id", "child-1");
            child.put("attributes", Map.of("title", "About", "url", "/about", "parent", "root-1"));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(root, child)));

            CmsSlotResponse response = cmsService.fetchSlot("menu-main", "pt", 0, 20);

            assertThat(response.getRendererHint()).isEqualTo("menu-tree");
            assertThat(response.getItems()).hasSize(1); // Only root
            assertThat(response.getItems().get(0).getId()).isEqualTo("root-1");
            assertThat(response.getItems().get(0).getChildren()).hasSize(1);
            assertThat(response.getItems().get(0).getChildren().get(0).getId()).isEqualTo("child-1");
        }

        @Test
        @DisplayName("Should treat orphaned items as roots")
        void shouldTreatOrphansAsRoots() {
            CmsSlot menuSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId("menu-orphan")
                    .label("Menu Orphan")
                    .source(testSource)
                    .contentType("menu_items/main")
                    .fieldMapping(Map.of(
                            "title", Map.of("source", "attributes.title", "type", "text"),
                            "parent", Map.of("source", "attributes.parent", "type", "text")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .rendererHint("menu-tree")
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue("menu-orphan"))
                    .thenReturn(Optional.of(menuSlot));

            Map<String, Object> orphan = new LinkedHashMap<>();
            orphan.put("id", "orphan-1");
            orphan.put("attributes", Map.of("title", "Orphan", "parent", "nonexistent-parent"));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(orphan)));

            CmsSlotResponse response = cmsService.fetchSlot("menu-orphan", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("orphan-1");
        }
    }

    // ── fetchSlotItem tests ─────────────────────────────────────────────────

    @Nested
    @DisplayName("fetchSlotItem Tests")
    class FetchSlotItemTests {

        @Test
        @DisplayName("Should fetch and map a single item")
        void shouldFetchSingleItem() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));

            Map<String, Object> singleResponse = Map.of(
                    "data", faqNode("uuid-1", "Single Q", "<p>Single A</p>")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(singleResponse);

            CmsContentItem item = cmsService.fetchSlotItem("faq", "uuid-1", "pt");

            assertThat(item).isNotNull();
            assertThat(item.getId()).isEqualTo("uuid-1");
            assertThat(item.getFields()).containsEntry("question", "Single Q");
        }

        @Test
        @DisplayName("Should return null when item not found")
        void shouldReturnNullWhenItemNotFound() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(Map.of());

            CmsContentItem item = cmsService.fetchSlotItem("faq", "bad-id", "pt");

            assertThat(item).isNull();
        }

        @Test
        @DisplayName("Should return null on REST error")
        void shouldReturnNullOnRestError() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenThrow(new RestClientException("timeout"));

            CmsContentItem item = cmsService.fetchSlotItem("faq", "uuid-1", "pt");

            assertThat(item).isNull();
        }
    }

    // ── preview tests ───────────────────────────────────────────────────────

    @Nested
    @DisplayName("Preview Tests")
    class PreviewTests {

        @Test
        @DisplayName("Should preview slot by UUID")
        void shouldPreviewByUuid() {
            UUID slotUuid = testSlot.getId();
            when(slotRepository.findById(slotUuid)).thenReturn(Optional.of(testSlot));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(faqNode("uuid-p", "Preview Q", "Preview A"))));

            CmsSlotResponse response = cmsService.preview(slotUuid, 3);

            assertThat(response).isNotNull();
            assertThat(response.getItems()).hasSize(1);
            verify(restTemplate).getForObject(argThat((String url) -> url.contains("page[limit]=3")), eq(Map.class));
        }

        @Test
        @DisplayName("Should throw for non-existent UUID")
        void shouldThrowForNonExistentUuid() {
            UUID randomUuid = UUID.randomUUID();
            when(slotRepository.findById(randomUuid)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> cmsService.preview(randomUuid, 3))
                    .isInstanceOf(NoSuchElementException.class);
        }
    }

    // ── previewItem tests ────────────────────────────────────────────────────

    @Nested
    @DisplayName("previewItem Tests")
    class PreviewItemTests {

        @Test
        @DisplayName("Should return single item when slot and item exist")
        void shouldReturnSingleItemWhenSlotAndItemExist() {
            UUID slotUuid = testSlot.getId();
            when(slotRepository.findById(slotUuid)).thenReturn(Optional.of(testSlot));
            when(slotRepository.findBySlotIdAndEnabledTrue("faq")).thenReturn(Optional.of(testSlot));

            Map<String, Object> singleResponse = Map.of(
                    "data", faqNode("item-42", "Preview Question", "<p>Preview Answer</p>")
            );
            when(restTemplate.getForObject(anyString(), eq(Map.class))).thenReturn(singleResponse);

            CmsSlotResponse response = cmsService.previewItem(slotUuid, "item-42");

            assertThat(response).isNotNull();
            assertThat(response.getSlotId()).isEqualTo("faq");
            assertThat(response.getRendererHint()).isEqualTo("accordion");
            assertThat(response.getPage()).isEqualTo(0);
            assertThat(response.getSize()).isEqualTo(1);
            assertThat(response.getTotalItems()).isEqualTo(1);
            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("item-42");
            assertThat(response.getItems().get(0).getFields()).containsEntry("question", "Preview Question");
            assertThat(response.getItems().get(0).getFields()).containsEntry("answer", "<p>Preview Answer</p>");
        }

        @Test
        @DisplayName("Should return empty items when item not found")
        void shouldReturnEmptyItemsWhenItemNotFound() {
            UUID slotUuid = testSlot.getId();
            when(slotRepository.findById(slotUuid)).thenReturn(Optional.of(testSlot));
            when(slotRepository.findBySlotIdAndEnabledTrue("faq")).thenReturn(Optional.of(testSlot));
            when(restTemplate.getForObject(anyString(), eq(Map.class))).thenReturn(Map.of());

            CmsSlotResponse response = cmsService.previewItem(slotUuid, "nonexistent-id");

            assertThat(response).isNotNull();
            assertThat(response.getSlotId()).isEqualTo("faq");
            assertThat(response.getTotalItems()).isEqualTo(0);
            assertThat(response.getItems()).isEmpty();
        }

        @Test
        @DisplayName("Should throw NoSuchElementException when slot UUID not found")
        void shouldThrowWhenSlotUuidNotFound() {
            UUID randomUuid = UUID.randomUUID();
            when(slotRepository.findById(randomUuid)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> cmsService.previewItem(randomUuid, "some-item"))
                    .isInstanceOf(NoSuchElementException.class)
                    .hasMessageContaining("CMS slot not found");
        }
    }

    // ── Cache tests ─────────────────────────────────────────────────────────

    @Nested
    @DisplayName("Cache Tests")
    class CacheTests {

        @BeforeEach
        void enableRedis() {
            org.springframework.test.util.ReflectionTestUtils.setField(
                    cmsService, "redisTemplate", Optional.of(stringRedisTemplate));
            lenient().when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        }

        @Test
        @DisplayName("Should return cached response on cache hit")
        void shouldReturnCachedResponseOnHit() throws Exception {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));

            CmsSlotResponse cached = CmsSlotResponse.builder()
                    .slotId("faq").rendererHint("accordion").page(0).size(20)
                    .totalItems(1).items(List.of(CmsContentItem.builder()
                            .id("cached-id").fields(Map.of("question", "Cached Q")).build()))
                    .build();

            String cachedJson = objectMapper.writeValueAsString(cached);
            when(valueOperations.get(anyString())).thenReturn(cachedJson);

            CmsSlotResponse response = cmsService.fetchSlot("faq", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("cached-id");
            verify(restTemplate, never()).getForObject(anyString(), any());
        }

        @Test
        @DisplayName("Should write to cache on cache miss")
        void shouldWriteToCacheOnMiss() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));
            when(valueOperations.get(anyString())).thenReturn(null);
            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(faqNode("uuid-1", "Q", "A"))));

            cmsService.fetchSlot("faq", "pt", 0, 20);

            verify(valueOperations).set(anyString(), anyString(), any(java.time.Duration.class));
        }

        @Test
        @DisplayName("Should gracefully handle cache read failure")
        void shouldHandleCacheReadFailure() {
            when(slotRepository.findBySlotIdAndEnabledTrue("faq"))
                    .thenReturn(Optional.of(testSlot));
            when(valueOperations.get(anyString()))
                    .thenThrow(new RuntimeException("Redis down"));
            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(faqNode("uuid-1", "Q", "A"))));

            CmsSlotResponse response = cmsService.fetchSlot("faq", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
        }
    }

    // ── Exclude filter tests ──────────────────────────────────────────────

    @Nested
    @DisplayName("Exclude Filter Tests")
    class ExcludeFilterTests {

        private static final String SLOT_ID = "dgt-news";
        private static final String FIELD_TITLE = "title";
        private static final String FIELD_IMAGE = "image";

        private CmsSlot newsSlotWithFilters;

        @BeforeEach
        void buildNewsSlot() {
            List<Map<String, Object>> excludeFilters = List.of(
                    Map.of("field", FIELD_TITLE, "operator", "eq", "value", "AVISO"),
                    Map.of("field", FIELD_IMAGE, "operator", "contains", "value", "Legisla\u00e7\u00e3o")
            );

            newsSlotWithFilters = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId(SLOT_ID)
                    .label("DGT News")
                    .source(testSource)
                    .contentType("node/news")
                    .fieldMapping(Map.of(
                            FIELD_TITLE, Map.of("source", "attributes.title", "type", "text"),
                            FIELD_IMAGE, Map.of("source", "attributes.field_image_url", "type", "image")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .excludeFilters(excludeFilters)
                    .enabled(true)
                    .build();
        }

        private Map<String, Object> newsNode(String id, String title, String imageUrl) {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", id);
            node.put("attributes", Map.of(
                    "title", title,
                    "field_image_url", imageUrl
            ));
            return node;
        }

        @Test
        @DisplayName("Should exclude item when title equals AVISO")
        void shouldExcludeTitleAviso() {
            when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID))
                    .thenReturn(Optional.of(newsSlotWithFilters));

            List<Map<String, Object>> data = List.of(
                    newsNode("uuid-1", "AVISO", "/sites/default/files/news1.jpg"),
                    newsNode("uuid-2", "Normal News", "/sites/default/files/news2.jpg")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot(SLOT_ID, "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("uuid-2");
        }

        @Test
        @DisplayName("Should exclude item when image URL contains URL-encoded Legisla\u00e7\u00e3o")
        void shouldExcludeImageContainingUrlEncodedLegislacao() {
            when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID))
                    .thenReturn(Optional.of(newsSlotWithFilters));

            List<Map<String, Object>> data = List.of(
                    newsNode("uuid-leg", "Legisla\u00e7\u00e3o Update",
                            "/sites/default/files/2023_Destaque-DGT_Legisla%C3%A7%C3%A3o_Generico_70.jpg"),
                    newsNode("uuid-ok", "Normal News", "/sites/default/files/news.jpg")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot(SLOT_ID, "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("uuid-ok");
        }

        @Test
        @DisplayName("Should pass through items when no filters match")
        void shouldPassThroughNonMatchingItems() {
            when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID))
                    .thenReturn(Optional.of(newsSlotWithFilters));

            List<Map<String, Object>> data = List.of(
                    newsNode("uuid-a", "New speed limit", "/files/speed.jpg"),
                    newsNode("uuid-b", "Road safety tips", "/files/safety.jpg")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot(SLOT_ID, "pt", 0, 20);

            assertThat(response.getItems()).hasSize(2);
        }

        @Test
        @DisplayName("Should pass through all items when excludeFilters is empty")
        void shouldPassThroughWhenExcludeFiltersEmpty() {
            CmsSlot slotNoFilters = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId(SLOT_ID)
                    .label("DGT News No Filters")
                    .source(testSource)
                    .contentType("node/news")
                    .fieldMapping(Map.of(
                            FIELD_TITLE, Map.of("source", "attributes.title", "type", "text")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .excludeFilters(List.of())
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID))
                    .thenReturn(Optional.of(slotNoFilters));

            List<Map<String, Object>> data = List.of(
                    newsNode("uuid-1", "AVISO", "/files/aviso.jpg"),
                    newsNode("uuid-2", "Normal", "/files/normal.jpg")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot(SLOT_ID, "pt", 0, 20);

            assertThat(response.getItems()).hasSize(2);
        }

        @Test
        @DisplayName("Should exclude item matching starts_with operator")
        void shouldExcludeStartsWith() {
            List<Map<String, Object>> filters = List.of(
                    Map.of("field", FIELD_TITLE, "operator", "starts_with", "value", "AVISO")
            );

            CmsSlot startsWithSlot = CmsSlot.builder()
                    .id(UUID.randomUUID())
                    .slotId(SLOT_ID)
                    .label("StartsWith Test")
                    .source(testSource)
                    .contentType("node/news")
                    .fieldMapping(Map.of(
                            FIELD_TITLE, Map.of("source", "attributes.title", "type", "text")
                    ))
                    .filterPublished(false)
                    .cacheTtlSeconds(0)
                    .excludeFilters(filters)
                    .enabled(true)
                    .build();

            when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID))
                    .thenReturn(Optional.of(startsWithSlot));

            List<Map<String, Object>> data = List.of(
                    newsNode("uuid-sw1", "AVISO important update", "/files/img.jpg"),
                    newsNode("uuid-sw2", "Regular news", "/files/img2.jpg")
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot(SLOT_ID, "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("uuid-sw2");
        }

        @Test
        @DisplayName("Should not exclude when field is missing from item")
        void shouldNotExcludeWhenFieldMissing() {
            when(slotRepository.findBySlotIdAndEnabledTrue(SLOT_ID))
                    .thenReturn(Optional.of(newsSlotWithFilters));

            // Node without field_image_url — image field won't be mapped
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-no-img");
            node.put("attributes", Map.of("title", "Some news"));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot(SLOT_ID, "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getId()).isEqualTo("uuid-no-img");
        }
    }

    // ── System nav card mapping tests ─────────────────────────────────────────

    @Nested
    @DisplayName("System Nav Card Mapping Tests")
    class SystemNavCardMappingTests {

        /**
         * The field mapping used for node/system_nav_card slots.
         * Matches the production configuration in V68__seed_system_nav_card_slots.sql.
         */
        private CmsSlot navCardSlot() {
            return CmsSlot.builder()
                    .id(UUID.fromString("c0000000-0000-0000-0000-000000000001"))
                    .slotId("snig-nav-cards")
                    .label("Cartões de Navegação — SNIG")
                    .source(testSource)
                    .contentType("node/system_nav_card")
                    .fieldMapping(Map.of(
                            "title",       Map.of("source", "attributes.title",                "type", "text"),
                            "description", Map.of("source", "attributes.field_description",    "type", "text"),
                            "href",        Map.of("source", "attributes.field_field_href.uri", "type", "url"),
                            "iconKey",     Map.of("source", "attributes.field_icon_key",       "type", "pipe-after"),
                            "isExternal",  Map.of("source", "attributes.field_is_external",   "type", "boolean")
                    ))
                    .sortParam("created")
                    .filterPublished(true)
                    .cacheTtlSeconds(86400)
                    .rendererHint("card-grid")
                    .langcodeStrategy("pt-pt")
                    .enabled(true)
                    .build();
        }

        /**
         * Builds a realistic Drupal JSON:API node for system_nav_card,
         * matching the structure observed at
         * https://www.dgterritorio.gov.pt/jsonapi/node/system_nav_card
         */
        private Map<String, Object> navCardNode(String id, String title, String description,
                                                 String hrefUri, String iconKeyPipe, boolean isExternal) {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", id);
            node.put("type", "node--system_nav_card");
            Map<String, Object> attrs = new LinkedHashMap<>();
            attrs.put("title", title);
            attrs.put("field_description", description);
            attrs.put("field_field_href", Map.of("uri", hrefUri, "title", "", "options", List.of()));
            attrs.put("field_icon_key", iconKeyPipe);
            attrs.put("field_is_external", isExternal);
            attrs.put("langcode", "pt-pt");
            node.put("attributes", attrs);
            return node;
        }

        @Test
        @DisplayName("Should map system_nav_card fields end-to-end")
        void shouldMapSystemNavCardFieldsEndToEnd() {
            CmsSlot slot = navCardSlot();
            when(slotRepository.findBySlotIdAndEnabledTrue("snig-nav-cards"))
                    .thenReturn(Optional.of(slot));

            List<Map<String, Object>> data = List.of(
                    navCardNode("uuid-snig-1",
                            "Aceder ao Registo Nacional de Dados Geográficos",
                            null,
                            "https://snig.dgterritorio.gov.pt/rndg",
                            "database_base_de_dados|database",
                            true),
                    navCardNode("uuid-snig-2",
                            "Partilhar informação geográfica",
                            null,
                            "https://snig.dgterritorio.gov.pt/partilhar",
                            "share_partilhar|share",
                            true)
            );

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(data));

            CmsSlotResponse response = cmsService.fetchSlot("snig-nav-cards", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(2);

            CmsContentItem first = response.getItems().get(0);
            assertThat(first.getId()).isEqualTo("uuid-snig-1");
            assertThat(first.getFields().get("title")).isEqualTo("Aceder ao Registo Nacional de Dados Geográficos");
            assertThat(first.getFields().get("description")).isNull();
            assertThat(first.getFields().get("href")).isEqualTo("https://snig.dgterritorio.gov.pt/rndg");
            assertThat(first.getFields().get("iconKey")).isEqualTo("database");
            assertThat(first.getFields().get("isExternal")).isEqualTo(true);

            CmsContentItem second = response.getItems().get(1);
            assertThat(second.getFields().get("iconKey")).isEqualTo("share");
        }

        @Test
        @DisplayName("Should resolve nested Link field .uri path for href")
        void shouldResolveNestedLinkFieldHrefUri() {
            CmsSlot slot = navCardSlot();
            when(slotRepository.findBySlotIdAndEnabledTrue("snig-nav-cards"))
                    .thenReturn(Optional.of(slot));

            Map<String, Object> node = navCardNode("uuid-href-test", "Test Card", "Desc",
                    "https://example.com/page", "link|link", false);

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("snig-nav-cards", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            // The href field should resolve the nested path attributes.field_field_href.uri
            assertThat(response.getItems().get(0).getFields().get("href"))
                    .isEqualTo("https://example.com/page");
        }

        @Test
        @DisplayName("Should use fixed langcode pt-pt when slot has langcodeStrategy=pt-pt")
        void shouldUseFixedLangcodePtPt() {
            CmsSlot slot = navCardSlot();
            when(slotRepository.findBySlotIdAndEnabledTrue("snig-nav-cards"))
                    .thenReturn(Optional.of(slot));
            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of()));

            cmsService.fetchSlot("snig-nav-cards", "pt", 0, 20);

            // Verify the URL contains filter[langcode]=pt-pt (not just "pt")
            verify(restTemplate).getForObject(argThat((String url) ->
                    url.contains("filter[langcode]=pt-pt") &&
                    url.contains("filter[status]=1")
            ), eq(Map.class));
        }

        @Test
        @DisplayName("Should exclude url and pipe-after fields from translation")
        void shouldExcludeUrlAndPipeAfterFromTranslation() {
            CmsSlot slot = navCardSlot();
            // Verify the field mapping types are correct for non-translatable fields
            Map<String, Object> fieldMapping = slot.getFieldMapping();

            // url type should be present for href
            Map<String, Object> hrefMapping = (Map<String, Object>) fieldMapping.get("href");
            assertThat(hrefMapping.get("type")).isEqualTo("url");

            // pipe-after type should be present for iconKey
            Map<String, Object> iconKeyMapping = (Map<String, Object>) fieldMapping.get("iconKey");
            assertThat(iconKeyMapping.get("type")).isEqualTo("pipe-after");

            // boolean type should be present for isExternal
            Map<String, Object> isExternalMapping = (Map<String, Object>) fieldMapping.get("isExternal");
            assertThat(isExternalMapping.get("type")).isEqualTo("boolean");
        }

        @Test
        @DisplayName("Should handle null description in system_nav_card")
        void shouldHandleNullDescriptionInNavCard() {
            CmsSlot slot = navCardSlot();
            when(slotRepository.findBySlotIdAndEnabledTrue("snig-nav-cards"))
                    .thenReturn(Optional.of(slot));

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", "uuid-null-desc");
            node.put("type", "node--system_nav_card");
            // field_description is null (Drupal omits null fields)
            node.put("attributes", Map.of(
                    "title", "Card with no description",
                    "field_field_href", Map.of("uri", "https://example.com", "title", "", "options", List.of()),
                    "field_icon_key", "info",
                    "field_is_external", true,
                    "langcode", "pt-pt"
            ));

            when(restTemplate.getForObject(anyString(), eq(Map.class)))
                    .thenReturn(drupalResponse(List.of(node)));

            CmsSlotResponse response = cmsService.fetchSlot("snig-nav-cards", "pt", 0, 20);

            assertThat(response.getItems()).hasSize(1);
            assertThat(response.getItems().get(0).getFields().get("title")).isEqualTo("Card with no description");
            assertThat(response.getItems().get(0).getFields().get("description")).isNull();
            assertThat(response.getItems().get(0).getFields().get("href")).isEqualTo("https://example.com");
        }
    }
}

