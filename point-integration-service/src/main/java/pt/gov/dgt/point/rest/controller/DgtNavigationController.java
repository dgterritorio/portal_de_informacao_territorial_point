package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pt.gov.dgt.point.rest.dto.DgtNavItem;
import pt.gov.dgt.point.rest.service.DgtNavigationService;

import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Public endpoint that exposes the DGT website navigation tree.
 *
 * <pre>GET /api/dgt/navigation</pre>
 *
 * The response is served from the {@link DgtNavigationService} two-layer cache
 * (Redis → in-memory) so the request is always fast. A {@code Cache-Control: max-age=3600}
 * header is added so browsers and CDN edge nodes can cache it for one hour.
 */
@Slf4j
@RestController
@RequestMapping("/api/dgt")
@RequiredArgsConstructor
public class DgtNavigationController {

    private final DgtNavigationService navigationService;

    /**
     * Returns the DGT navigation tree for the requested language.
     *
     * @param lang BCP-47 base language code (default {@code "pt"}).
     *             Unsupported codes fall back to Portuguese.
     */
    @GetMapping("/navigation")
    public ResponseEntity<List<DgtNavItem>> getNavigation(
            @RequestParam(name = "lang", defaultValue = "pt") String lang) {
        List<DgtNavItem> items = navigationService.getNavigation(lang);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).mustRevalidate())
                .body(items);
    }
}

