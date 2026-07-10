package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.PlannedImprovementDto;
import pt.gov.dgt.point.rest.entity.PlannedImprovement;
import pt.gov.dgt.point.rest.service.PlannedImprovementService;

import java.util.Map;

/**
 * REST controller for planned improvements management.
 */
@RestController
@RequestMapping("/api/admin/improvements")
@RequiredArgsConstructor
@Slf4j
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
public class PlannedImprovementController extends AbstractController {

    private final PlannedImprovementService improvementService;

    /**
     * Create new improvement.
     */
    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
    public ResponseEntity<PlannedImprovementDto> createImprovement(
            Authentication authentication,
            @RequestBody PlannedImprovementDto dto
    ) {
        String username = extractUsername(authentication);
        log.info("Admin '{}' creating improvement: {}", username, dto.getTitle());

        PlannedImprovementDto created = improvementService.createImprovement(dto, username);
        return ResponseEntity.ok(created);
    }

    /**
     * Get all improvements with pagination.
     */
    @GetMapping
    public ResponseEntity<Page<PlannedImprovementDto>> getAllImprovements(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) PlannedImprovement.ImprovementStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(defaultValue = "DESC") String direction
    ) {
        log.info("Getting improvements - search: {}, status: {}, page: {}, size: {}", search, status, page, size);

        Sort.Direction sortDirection = Sort.Direction.fromString(direction);
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sort));

        Page<PlannedImprovementDto> improvements;
        if (search != null && !search.isEmpty()) {
            improvements = improvementService.searchImprovements(search, pageable);
        } else if (status != null) {
            improvements = improvementService.getImprovementsByStatus(status, pageable);
        } else {
            improvements = improvementService.getAllImprovements(pageable);
        }

        return ResponseEntity.ok(improvements);
    }

    /**
     * Get improvement by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<PlannedImprovementDto> getImprovement(@PathVariable Long id) {
        log.info("Getting improvement {}", id);
        PlannedImprovementDto improvement = improvementService.getImprovement(id);
        if (improvement == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(improvement);
    }

    /**
     * Update improvement.
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
    public ResponseEntity<PlannedImprovementDto> updateImprovement(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody PlannedImprovementDto dto
    ) {
        String username = extractUsername(authentication);
        log.info("Admin '{}' updating improvement {}", username, id);

        PlannedImprovementDto updated = improvementService.updateImprovement(id, dto);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    /**
     * Delete improvement.
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Map<String, Boolean>> deleteImprovement(
            Authentication authentication,
            @PathVariable Long id
    ) {
        String username = extractUsername(authentication);
        log.info("Admin '{}' deleting improvement {}", username, id);

        boolean success = improvementService.deleteImprovement(id);
        return ResponseEntity.ok(Map.of("success", success));
    }

    /**
     * Get improvement statistics.
     */
    @GetMapping("/statistics")
    public ResponseEntity<PlannedImprovementService.ImprovementStatistics> getStatistics() {
        log.info("Getting improvement statistics");
        PlannedImprovementService.ImprovementStatistics stats = improvementService.getStatistics();
        return ResponseEntity.ok(stats);
    }
}

