package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.repository.HelpPageRepository;

import java.util.Map;

/**
 * Public REST controller for help page content.
 * <p>
 * Returns the raw JSONB content from the {@code help_page} table.
 * The calling client selects the correct locale from the bilingual
 * {@code {"pt": …, "en": …}} structure in each text field.
 * <p>
 * No authentication required.
 */
@Slf4j
@RestController
@RequestMapping("/api/help-page")
@RequiredArgsConstructor
public class HelpPageController {

    private final HelpPageRepository helpPageRepository;

    /**
     * Returns the help page content for the given slug, or 404 if not found.
     *
     * @param slug page identifier (e.g., "ajuda")
     * @return the raw contentJson map
     */
    @GetMapping("/{slug}")
    public ResponseEntity<Map<String, Object>> getBySlug(@PathVariable String slug) {
        return helpPageRepository.findById(slug)
                .map(page -> ResponseEntity.ok(page.getContentJson()))
                .orElseGet(() -> {
                    log.info("Help page not found: {}", slug);
                    return ResponseEntity.notFound().build();
                });
    }
}
