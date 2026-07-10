package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import pt.gov.dgt.point.rest.dto.CmsPageDto;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.dto.HelpPageDto;
import pt.gov.dgt.point.rest.dto.CmsSettingDto;
import pt.gov.dgt.point.rest.dto.SlotTemplateDto;
import pt.gov.dgt.point.rest.entity.CmsPage;
import pt.gov.dgt.point.rest.entity.CmsSetting;
import pt.gov.dgt.point.rest.entity.CmsSlot;
import pt.gov.dgt.point.rest.entity.CmsSource;
import pt.gov.dgt.point.rest.entity.HelpPage;
import pt.gov.dgt.point.rest.repository.CmsPageRepository;
import pt.gov.dgt.point.rest.repository.CmsSettingRepository;
import pt.gov.dgt.point.rest.repository.CmsSlotRepository;
import pt.gov.dgt.point.rest.repository.CmsSourceRepository;
import pt.gov.dgt.point.rest.repository.HelpPageRepository;
import pt.gov.dgt.point.rest.service.GenericCmsService;

import java.util.*;

/**
 * Admin REST controller for managing CMS sources, slots, and pages.
 * Requires ADMIN or EDITOR role.
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/cms")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'EDITOR')")
public class CmsAdminController {

    private final CmsSourceRepository sourceRepository;
    private final CmsSlotRepository slotRepository;
    private final CmsPageRepository pageRepository;
    private final CmsSettingRepository settingRepository;
    private final HelpPageRepository helpPageRepository;
    private final GenericCmsService cmsService;
    private final RestTemplate restTemplate;

    // ── Sources ──────────────────────────────────────────────────────────────

    @GetMapping("/sources")
    public ResponseEntity<List<CmsSource>> listSources() {
        return ResponseEntity.ok(sourceRepository.findAllByOrderByNameAsc());
    }

    @PostMapping("/sources")
    public ResponseEntity<CmsSource> createSource(@RequestBody CmsSource source) {
        source.setId(null);
        CmsSource saved = sourceRepository.save(source);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/sources/{id}")
    public ResponseEntity<CmsSource> updateSource(@PathVariable UUID id, @RequestBody CmsSource source) {
        return sourceRepository.findById(id)
                .map(existing -> {
                    existing.setName(source.getName());
                    existing.setType(source.getType());
                    existing.setBaseUrl(source.getBaseUrl());
                    existing.setAuthType(source.getAuthType());
                    existing.setAuthUsername(source.getAuthUsername());
                    existing.setAuthPassword(source.getAuthPassword());
                    existing.setEnabled(source.getEnabled());
                    return ResponseEntity.ok(sourceRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/sources/{id}/test")
    public ResponseEntity<Map<String, Object>> testSource(@PathVariable UUID id) {
        return sourceRepository.findById(id)
                .map(source -> {
                    try {
                        String url = UriComponentsBuilder
                                .fromUriString(source.getBaseUrl())
                                .build()
                                .toUriString();
                        restTemplate.getForObject(url, Map.class);
                        return ResponseEntity.ok(Map.<String, Object>of(
                                "status", "ok",
                                "message", "Connection successful"));
                    } catch (Exception e) {
                        return ResponseEntity.ok(Map.<String, Object>of(
                                "status", "error",
                                "message", e.getMessage()));
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Discover available JSON:API resource type paths from a CMS source.
     * Fetches the Drupal JSON:API root ({@code /jsonapi/}) and extracts the
     * {@code links} object, converting each key from Drupal's
     * {@code entity_type--bundle} format to the URL path form
     * {@code entity_type/bundle}.
     * <p>
     * Only returns content-like resource types (node, taxonomy_term,
     * menu_link_content, block_content, file) — excludes Drupal config entities.
     *
     * @param id Source UUID
     * @return sorted list of resource type paths, e.g. {@code ["node/article", "node/faq", ...]}
     */
    @GetMapping("/sources/{id}/resource-types")
    public ResponseEntity<List<String>> getResourceTypes(@PathVariable UUID id) {
        return sourceRepository.findById(id)
                .map(source -> {
                    try {
                        String url = UriComponentsBuilder
                                .fromUriString(source.getBaseUrl())
                                .build()
                                .toUriString();
                        @SuppressWarnings("unchecked")
                        Map<String, Object> root = restTemplate.getForObject(url, Map.class);
                        if (root == null || !(root.get("links") instanceof Map)) {
                            return ResponseEntity.ok(List.<String>of());
                        }
                        @SuppressWarnings("unchecked")
                        Map<String, Object> links = (Map<String, Object>) root.get("links");

                        // Prefixes of Drupal entity types that contain actual content
                        Set<String> contentPrefixes = Set.of(
                                "node--", "taxonomy_term--", "menu_link_content--",
                                "block_content--", "file--", "paragraph--", "media--"
                        );

                        List<String> types = links.keySet().stream()
                                .filter(key -> contentPrefixes.stream().anyMatch(key::startsWith))
                                .map(key -> key.replace("--", "/"))   // node--article → node/article
                                .sorted()
                                .toList();

                        return ResponseEntity.ok(types);
                    } catch (Exception e) {
                        log.warn("Could not discover resource types from source {}: {}", id, e.getMessage());
                        return ResponseEntity.<List<String>>ok(List.of());
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Browse content items from a CMS source's JSON:API endpoint.
     * Proxies paginated requests to the external CMS with sort and filter support.
     *
     * @param sourceId    Source UUID
     * @param contentType JSON:API content type path (e.g. "node/biografia")
     * @param page        Zero-based page index (default 0)
     * @param limit       Items per page (default 20, max 50)
     * @param sort        JSON:API sort parameter (e.g. "field_ordenacao")
     * @param filter      Additional filter key (e.g. "filter[status]")
     * @return paginated list of raw JSON:API items with total count
     */
    @GetMapping("/sources/{sourceId}/content")
    public ResponseEntity<Map<String, Object>> browseSourceContent(
            @PathVariable UUID sourceId,
            @RequestParam String contentType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String filter) {

        return sourceRepository.findById(sourceId)
                .map(source -> {
                    try {
                        int effectiveLimit = Math.min(Math.max(limit, 1), 50);

                        UriComponentsBuilder builder = UriComponentsBuilder
                                .fromUriString(source.getBaseUrl())
                                .pathSegment(contentType.split("/"))
                                .queryParam("page[offset]", page * effectiveLimit)
                                .queryParam("page[limit]", effectiveLimit);

                        if (sort != null && !sort.isBlank()) {
                            builder.queryParam("sort", sort);
                        }
                        if (filter != null && !filter.isBlank()) {
                            builder.queryParam("filter[status]", filter);
                        }

                        String url = builder.build().toUriString();
                        log.debug("Browsing content from: {}", url);

                        @SuppressWarnings("unchecked")
                        Map<String, Object> response = restTemplate.getForObject(url, Map.class);
                        if (response == null) {
                            return ResponseEntity.ok(Map.<String, Object>of(
                                    "items", List.of(), "total", 0, "page", page, "limit", effectiveLimit));
                        }

                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> items = (List<Map<String, Object>>) response.getOrDefault("data", List.of());

                        int total = items.size();
                        if (response.get("meta") instanceof Map meta) {
                            @SuppressWarnings("unchecked")
                            Map<String, Object> metaMap = meta;
                            if (metaMap.get("count") instanceof Number count) {
                                total = count.intValue();
                            }
                        }

                        Map<String, Object> result = new LinkedHashMap<>();
                        result.put("items", items);
                        result.put("total", total);
                        result.put("page", page);
                        result.put("limit", effectiveLimit);
                        return ResponseEntity.ok(result);
                    } catch (Exception e) {
                        log.warn("Failed to browse content from source {}: {}", sourceId, e.getMessage());
                        return ResponseEntity.ok(Map.<String, Object>of(
                                "items", List.of(), "total", 0, "page", page, "limit", limit,
                                "error", e.getMessage()));
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ── Slot Templates ────────────────────────────────────────────────────────

    /**
     * Returns predefined slot configuration templates for common content types.
     * These templates pre-fill field mappings and other slot properties so that
     * backoffice users don't have to manually configure the mapping for known
     * content types like {@code node/info_system_nav_card}.
     */
    @GetMapping("/slot-templates")
    public ResponseEntity<List<SlotTemplateDto>> listSlotTemplates() {
        return ResponseEntity.ok(SLOT_TEMPLATES);
    }

    // ── Slots ────────────────────────────────────────────────────────────────

    @GetMapping("/slots")
    public ResponseEntity<List<CmsSlot>> listSlots() {
        return ResponseEntity.ok(slotRepository.findAllByOrderBySlotIdAsc());
    }

    @PostMapping("/slots")
    public ResponseEntity<CmsSlot> createSlot(@RequestBody CmsSlot slot) {
        slot.setId(null);
        // Resolve source reference
        if (slot.getSource() != null && slot.getSource().getId() != null) {
            CmsSource source = sourceRepository.findById(slot.getSource().getId())
                    .orElseThrow(() -> new NoSuchElementException("Source not found"));
            slot.setSource(source);
        }
        CmsSlot saved = slotRepository.save(slot);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/slots/{id}")
    public ResponseEntity<CmsSlot> updateSlot(@PathVariable UUID id, @RequestBody CmsSlot slot) {
        return slotRepository.findById(id)
                .map(existing -> {
                    existing.setLabel(slot.getLabel());
                    existing.setContentType(slot.getContentType());
                    existing.setFieldMapping(slot.getFieldMapping());
                    existing.setSortParam(slot.getSortParam());
                    existing.setFilterPublished(slot.getFilterPublished());
                    existing.setCacheTtlSeconds(slot.getCacheTtlSeconds());
                    existing.setRendererHint(slot.getRendererHint());
                    existing.setEnabled(slot.getEnabled());
                    existing.setExcludeFilters(slot.getExcludeFilters() != null ? slot.getExcludeFilters() : List.of());
                    existing.setDefaultSize(slot.getDefaultSize());
                    if (slot.getSource() != null && slot.getSource().getId() != null) {
                        CmsSource source = sourceRepository.findById(slot.getSource().getId())
                                .orElseThrow(() -> new NoSuchElementException("Source not found"));
                        existing.setSource(source);
                    }
                    return ResponseEntity.ok(slotRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/slots/{id}/preview")
    public ResponseEntity<CmsSlotResponse> previewSlot(
            @PathVariable UUID id,
            @RequestParam(required = false) String itemId) {
        try {
            CmsSlotResponse response = itemId != null && !itemId.isBlank()
                    ? cmsService.previewItem(id, itemId)
                    : cmsService.preview(id, 3);
            return ResponseEntity.ok(response);
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error previewing slot {}: {}", id, e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/slots/{id}")
    public ResponseEntity<Map<String, Object>> deleteSlot(@PathVariable UUID id) {
        return slotRepository.findById(id)
                .map(slot -> {
                    // Invalidate cache for this slot before deleting
                    cmsService.invalidateCache(slot.getSlotId());
                    slotRepository.delete(slot);
                    log.info("Deleted CMS slot: {} ({})", slot.getSlotId(), slot.getLabel());
                    return ResponseEntity.ok(Map.<String, Object>of(
                            "message", "Slot deleted: " + slot.getSlotId(),
                            "id", id.toString()));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/slots/{id}/cache")
    public ResponseEntity<Map<String, String>> invalidateSlotCache(@PathVariable UUID id) {
        return slotRepository.findById(id)
                .map(slot -> {
                    cmsService.invalidateCache(slot.getSlotId());
                    return ResponseEntity.ok(Map.of("message",
                            "Cache invalidated for slot: " + slot.getSlotId()));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ── Pages ────────────────────────────────────────────────────────────────

    @GetMapping("/pages")
    public ResponseEntity<List<CmsPageDto>> listPages() {
        List<CmsPageDto> pages = pageRepository.findAllByOrderByNavOrderAsc()
                .stream()
                .map(CmsPageDto::from)
                .toList();
        return ResponseEntity.ok(pages);
    }

    @GetMapping("/pages/{id}")
    public ResponseEntity<CmsPageDto> getPage(@PathVariable UUID id) {
        return pageRepository.findById(id)
                .map(CmsPageDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/pages")
    public ResponseEntity<CmsPageDto> createPage(@RequestBody CmsPageDto dto) {
        CmsPage page = CmsPage.builder()
                .slug(dto.getSlug())
                .pageTitle(dto.getPageTitle())
                .slotId(dto.getSlotId())
                .itemId(dto.getItemId())
                .navLabel(dto.getNavLabel())
                .navOrder(dto.getNavOrder() != null ? dto.getNavOrder() : 0)
                .navEnabled(dto.getNavEnabled() != null ? dto.getNavEnabled() : false)
                .enabled(dto.getEnabled() != null ? dto.getEnabled() : true)
                .build();
        CmsPage saved = pageRepository.save(page);
        return ResponseEntity.status(HttpStatus.CREATED).body(CmsPageDto.from(saved));
    }

    @PutMapping("/pages/{id}")
    public ResponseEntity<CmsPageDto> updatePage(@PathVariable UUID id, @RequestBody CmsPageDto dto) {
        return pageRepository.findById(id)
                .map(existing -> {
                    existing.setSlug(dto.getSlug());
                    existing.setPageTitle(dto.getPageTitle());
                    existing.setSlotId(dto.getSlotId());
                    existing.setItemId(dto.getItemId());
                    existing.setSourceUrl(dto.getSourceUrl());
                    existing.setNavLabel(dto.getNavLabel());
                    existing.setNavOrder(dto.getNavOrder());
                    existing.setNavEnabled(dto.getNavEnabled());
                    existing.setEnabled(dto.getEnabled());
                    return ResponseEntity.ok(CmsPageDto.from(pageRepository.save(existing)));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/pages/{id}")
    public ResponseEntity<Void> deletePage(@PathVariable UUID id) {
        if (!pageRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        pageRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ── Help Pages ────────────────────────────────────────────────────────────

    @GetMapping("/help-page/{slug}")
    public ResponseEntity<HelpPageDto> getHelpPage(@PathVariable String slug) {
        return helpPageRepository.findById(slug)
                .map(HelpPageDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/help-page/{slug}")
    public ResponseEntity<HelpPageDto> saveHelpPage(
            @PathVariable String slug,
            @RequestBody Map<String, Object> contentJson) {
        HelpPage page = helpPageRepository.findById(slug)
                .orElse(HelpPage.builder().slug(slug).build());
        page.setContentJson(contentJson);
        HelpPage saved = helpPageRepository.save(page);
        log.info("Help page '{}' updated", slug);
        return ResponseEntity.ok(HelpPageDto.from(saved));
    }

    // ── Settings ──────────────────────────────────────────────────────────────

    @GetMapping("/settings")
    public ResponseEntity<List<CmsSettingDto>> listSettings() {
        List<CmsSettingDto> settings = settingRepository.findByKey("contentDropdownLabel")
                .stream()
                .map(CmsSettingDto::from)
                .toList();
        return ResponseEntity.ok(settings);
    }

    @PutMapping("/settings")
    public ResponseEntity<List<CmsSettingDto>> updateSettings(
            @RequestBody List<CmsSettingDto> dtos) {
        List<CmsSetting> saved = dtos.stream()
                .map(dto -> {
                    CmsSetting setting = settingRepository.findByKeyAndLocale(dto.getKey(), dto.getLocale())
                            .orElse(CmsSetting.builder()
                                    .key(dto.getKey())
                                    .locale(dto.getLocale())
                                    .build());
                    setting.setValue(dto.getValue());
                    return settingRepository.save(setting);
                })
                .toList();
        log.info("CMS settings updated: {} entries", saved.size());
        return ResponseEntity.ok(saved.stream().map(CmsSettingDto::from).toList());
    }

    // ── Slot Templates (static) ────────────────────────────────────────────────

    private static final List<SlotTemplateDto> SLOT_TEMPLATES = List.of(
            new SlotTemplateDto(
                    "system_nav_card",
                    "Information System Navigation Card",
                    "node--system_nav_card",
                    "menu-tree",
                    "passthrough",
                    300,
                    true,
                    new LinkedHashMap<>() {{
                        put("title", Map.of("source", "attributes.title", "type", "text"));
                        put("href", Map.of("source", "attributes.field_field_href.uri", "type", "url"));
                        put("iconKey", Map.of("source", "attributes.field_icon_key", "type", "pipe-after"));
                        put("isExternal", Map.of("source", "attributes.field_is_external", "type", "boolean"));
                        put("description", Map.of("source", "attributes.field_description", "type", "text"));
                    }},
                    new LinkedHashMap<>()
            )
    );
}
