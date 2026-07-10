package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.CmsPageDto;
import pt.gov.dgt.point.rest.repository.CmsPageRepository;

import java.util.List;

/**
 * Public REST controller exposing CMS page registry entries.
 * <p>
 * No authentication required — used by the public portal to build header
 * navigation and resolve dynamic page routes.
 */
@RestController
@RequestMapping("/api/cms/pages")
@RequiredArgsConstructor
public class CmsPageController {

    private final CmsPageRepository cmsPageRepository;

    /**
     * Returns all nav-enabled CMS pages ordered by nav position.
     */
    @GetMapping
    public ResponseEntity<List<CmsPageDto>> listNavPages() {
        List<CmsPageDto> pages = cmsPageRepository
                .findByNavEnabledTrueAndEnabledTrueOrderByNavOrderAsc()
                .stream()
                .map(CmsPageDto::from)
                .toList();
        return ResponseEntity.ok(pages);
    }

    /**
     * Returns a single enabled CMS page by its URL slug, or 404 if not found.
     */
    @GetMapping("/by-path")
    public ResponseEntity<CmsPageDto> findBySlug(@RequestParam String slug) {
        return cmsPageRepository.findBySlugAndEnabledTrue(slug)
                .map(CmsPageDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
