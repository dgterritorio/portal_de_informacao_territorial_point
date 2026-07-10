package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;
import pt.gov.dgt.point.rest.repository.TranslationOverrideVersionRepository;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Public REST controller exposing the current i18n string overrides for
 * point-web, keyed by namespace. Each namespace's value is the bilingual
 * {@code {"pt": {...}, "en": {...}}} document of its most recent saved version.
 * <p>
 * point-web fetches this at runtime and merges it on top of its static
 * message catalogs. No authentication required — this is the same text that
 * is already sent to every visitor's browser.
 */
@Slf4j
@RestController
@RequestMapping("/api/translations")
@RequiredArgsConstructor
public class TranslationController {

    private final TranslationOverrideVersionRepository repository;

    @GetMapping
    public ResponseEntity<Map<String, Map<String, Object>>> getCurrentOverrides() {
        Map<String, Map<String, Object>> result = new LinkedHashMap<>();
        for (TranslationOverrideVersion version : repository.findAllByOrderByNamespaceAscIdDesc()) {
            // Rows arrive grouped by namespace with the newest id first, so the
            // first row seen for a namespace is its current override.
            result.putIfAbsent(version.getNamespace(), version.getContentJson());
        }
        return ResponseEntity.ok(result);
    }
}
