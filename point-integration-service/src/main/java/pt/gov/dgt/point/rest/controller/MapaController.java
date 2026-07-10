package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.MapaPointItem;
import pt.gov.dgt.point.rest.service.MapaSearchService;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/mapa")
@RequiredArgsConstructor
public class MapaController {

    private final MapaSearchService mapaSearchService;

    @GetMapping("/search")
    public ResponseEntity<List<MapaPointItem>> search(
        @RequestParam(defaultValue = "") String q,
        @RequestParam(defaultValue = "20") Integer limit
    ) {
        if (q.trim().length() < 2) return ResponseEntity.ok(List.of());
        log.debug("MAPA search request: q={}, limit={}", q, limit);
        return ResponseEntity.ok(mapaSearchService.searchPool(q.trim(), limit));
    }
}
