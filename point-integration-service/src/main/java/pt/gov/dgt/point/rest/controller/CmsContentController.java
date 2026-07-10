package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.service.GenericCmsService;

import java.util.NoSuchElementException;

/**
 * Public REST controller for generic CMS content delivery.
 * Serves content from any configured CMS slot.
 */
@Slf4j
@RestController
@RequestMapping("/api/cms/content")
@RequiredArgsConstructor
public class CmsContentController {

    private final GenericCmsService cmsService;

    /**
     * Get content items for a slot.
     *
     * @param slotId the slot identifier (e.g. "news", "faq", "homepage-stats")
     * @param lang   optional language code (e.g. "pt", "en")
     * @param page   page number (0-based)
     * @param size   page size
     * @return CmsSlotResponse with mapped items
     */
    @GetMapping("/{slotId}")
    public ResponseEntity<CmsSlotResponse> getSlotContent(
            @PathVariable String slotId,
            @RequestParam(defaultValue = "pt") String lang,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        log.info("CMS content request: slot={}, lang={}, page={}, size={}", slotId, lang, page, size);
        try {
            CmsSlotResponse response = cmsService.fetchSlot(slotId, lang, page, size);
            return ResponseEntity.ok(response);
        } catch (NoSuchElementException e) {
            log.warn("CMS slot not found: {}", slotId);
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error fetching CMS content for slot {}: {}", slotId, e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Get a single content item from a slot.
     *
     * @param slotId the slot identifier
     * @param itemId the item ID (Drupal UUID)
     * @param lang   optional language code
     * @return single CmsContentItem
     */
    @GetMapping("/{slotId}/{itemId}")
    public ResponseEntity<CmsContentItem> getSlotItem(
            @PathVariable String slotId,
            @PathVariable String itemId,
            @RequestParam(defaultValue = "pt") String lang) {
        log.info("CMS item request: slot={}, item={}, lang={}", slotId, itemId, lang);
        try {
            CmsContentItem item = cmsService.fetchSlotItem(slotId, itemId, lang);
            if (item == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(item);
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error fetching CMS item {}/{}: {}", slotId, itemId, e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }
}

