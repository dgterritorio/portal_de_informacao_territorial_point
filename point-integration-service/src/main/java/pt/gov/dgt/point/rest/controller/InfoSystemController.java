package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pt.gov.dgt.point.rest.dto.InfoSystemDetailDto;
import pt.gov.dgt.point.rest.dto.InfoSystemDto;
import pt.gov.dgt.point.rest.service.InfoSystemService;

import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Public REST controller exposing information system entries.
 * <p>
 * Used by the public portal to build the "Sistemas de Informa&ccedil;&atilde;o"
 * dropdown menu and render system detail pages.
 */
@Slf4j
@RestController
@RequestMapping("/api/info-systems")
@RequiredArgsConstructor
public class InfoSystemController {

    private final InfoSystemService infoSystemService;

    /**
     * Returns all menu-enabled and page-enabled information systems ordered by menu position.
     * Cached for 5 minutes at the browser/CDN level.
     */
    @GetMapping
    public ResponseEntity<List<InfoSystemDto>> listMenuSystems() {
        List<InfoSystemDto> systems = infoSystemService.getMenuSystems();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).mustRevalidate())
                .body(systems);
    }

    /**
     * Returns a single enabled information system by its slug, including its navigation items.
     * If the system has a configured CMS slot, nav items from that slot are appended after
     * the database-managed items.
     *
     * @param slug the system URL slug
     * @param lang language code for CMS content (defaults to "pt")
     */
    @GetMapping("/{slug}")
    public ResponseEntity<InfoSystemDetailDto> getSystemBySlug(
            @PathVariable String slug,
            @RequestParam(defaultValue = "pt") String lang) {
        try {
            InfoSystemDetailDto system = infoSystemService.getSystemBySlug(slug, lang);
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).mustRevalidate())
                    .body(system);
        } catch (Exception e) {
            log.warn("Info system not found or disabled: {}", slug);
            return ResponseEntity.notFound().build();
        }
    }
}