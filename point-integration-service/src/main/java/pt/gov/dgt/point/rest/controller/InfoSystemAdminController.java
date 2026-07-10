package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.InfoSystemDetailDto;
import pt.gov.dgt.point.rest.dto.InfoSystemDto;
import pt.gov.dgt.point.rest.dto.InfoSystemNavItemDto;
import pt.gov.dgt.point.rest.service.InfoSystemService;

import java.util.List;
import java.util.UUID;

/**
 * Admin REST controller for managing information system entries and their navigation items.
 * Requires ADMIN or EDITOR role.
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/info-systems")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'EDITOR')")
public class InfoSystemAdminController {

    private final InfoSystemService infoSystemService;

    // ── Systems ──────────────────────────────────────────────────────────────

    @GetMapping
    public ResponseEntity<List<InfoSystemDto>> listSystems() {
        return ResponseEntity.ok(infoSystemService.getAllSystems());
    }

    @GetMapping("/{id}")
    public ResponseEntity<InfoSystemDetailDto> getSystem(@PathVariable UUID id) {
        try {
            return ResponseEntity.ok(infoSystemService.getSystemById(id));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping
    public ResponseEntity<InfoSystemDetailDto> createSystem(@RequestBody InfoSystemDetailDto dto) {
        try {
            InfoSystemDetailDto created = infoSystemService.createSystem(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            log.warn("Conflict creating system: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<InfoSystemDetailDto> updateSystem(@PathVariable UUID id, @RequestBody InfoSystemDetailDto dto) {
        try {
            InfoSystemDetailDto updated = infoSystemService.updateSystem(id, dto);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.warn("Error updating system {}: {}", id, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSystem(@PathVariable UUID id) {
        try {
            infoSystemService.deleteSystem(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            log.warn("Error deleting system {}: {}", id, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/reorder")
    public ResponseEntity<Void> reorderSystems(@RequestBody List<UUID> orderedIds) {
        infoSystemService.reorderSystems(orderedIds);
        return ResponseEntity.ok().build();
    }

    // ── Nav Items ────────────────────────────────────────────────────────────

    @GetMapping("/{systemId}/nav-items")
    public ResponseEntity<List<InfoSystemNavItemDto>> listNavItems(@PathVariable UUID systemId) {
        try {
            return ResponseEntity.ok(infoSystemService.getNavItems(systemId));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{systemId}/nav-items")
    public ResponseEntity<InfoSystemNavItemDto> createNavItem(
            @PathVariable UUID systemId, @RequestBody InfoSystemNavItemDto dto) {
        try {
            InfoSystemNavItemDto created = infoSystemService.createNavItem(systemId, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (Exception e) {
            log.warn("Error creating nav item for system {}: {}", systemId, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/{systemId}/nav-items/{navItemId}")
    public ResponseEntity<InfoSystemNavItemDto> updateNavItem(
            @PathVariable UUID systemId, @PathVariable UUID navItemId,
            @RequestBody InfoSystemNavItemDto dto) {
        try {
            InfoSystemNavItemDto updated = infoSystemService.updateNavItem(systemId, navItemId, dto);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.warn("Error updating nav item {}/{}: {}", systemId, navItemId, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{systemId}/nav-items/{navItemId}")
    public ResponseEntity<Void> deleteNavItem(@PathVariable UUID systemId, @PathVariable UUID navItemId) {
        try {
            infoSystemService.deleteNavItem(systemId, navItemId);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            log.warn("Error deleting nav item {}/{}: {}", systemId, navItemId, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{systemId}/nav-items/reorder")
    public ResponseEntity<Void> reorderNavItems(
            @PathVariable UUID systemId, @RequestBody List<UUID> orderedIds) {
        try {
            infoSystemService.reorderNavItems(systemId, orderedIds);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.warn("Error reordering nav items for system {}: {}", systemId, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}