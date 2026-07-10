package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.TranslationOverrideDto;
import pt.gov.dgt.point.rest.dto.TranslationOverrideSummaryDto;
import pt.gov.dgt.point.rest.dto.TranslationVersionDto;
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;
import pt.gov.dgt.point.rest.repository.TranslationOverrideVersionRepository;

import java.util.*;

/**
 * Admin REST controller for managing i18n string overrides for point-web.
 * Requires ADMIN or EDITOR role. Each namespace has its own append-only
 * version history; saving inserts a new version, restoring copies an old
 * version's content into a new one.
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/cms/translations")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'EDITOR')")
public class TranslationAdminController extends AbstractController {

    private final TranslationOverrideVersionRepository repository;

    @GetMapping
    public ResponseEntity<List<TranslationOverrideSummaryDto>> listOverrides() {
        Map<String, TranslationOverrideVersion> latestByNamespace = new LinkedHashMap<>();
        for (TranslationOverrideVersion version : repository.findAllByOrderByNamespaceAscIdDesc()) {
            latestByNamespace.putIfAbsent(version.getNamespace(), version);
        }

        List<TranslationOverrideSummaryDto> summaries = latestByNamespace.values().stream()
                .map(version -> TranslationOverrideSummaryDto.builder()
                        .namespace(version.getNamespace())
                        .keyCount(countOverriddenKeys(version.getContentJson()))
                        .updatedAt(version.getCreatedAt())
                        .updatedBy(version.getCreatedBy())
                        .build())
                .toList();

        return ResponseEntity.ok(summaries);
    }

    @GetMapping("/{namespace}")
    public ResponseEntity<TranslationOverrideDto> getOverride(@PathVariable String namespace) {
        return repository.findByNamespaceOrderByIdDesc(namespace).stream()
                .findFirst()
                .map(TranslationOverrideDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{namespace}")
    public ResponseEntity<TranslationOverrideDto> saveOverride(
            @PathVariable String namespace,
            @RequestBody Map<String, Object> content,
            Authentication authentication) {
        TranslationOverrideVersion version = TranslationOverrideVersion.builder()
                .namespace(namespace)
                .contentJson(content)
                .createdBy(extractUsernameForAudit(authentication))
                .build();
        TranslationOverrideVersion saved = repository.save(version);
        log.info("Translation override for namespace '{}' saved by {} (version {})",
                namespace, saved.getCreatedBy(), saved.getId());
        return ResponseEntity.ok(TranslationOverrideDto.from(saved));
    }

    @GetMapping("/{namespace}/versions")
    public ResponseEntity<List<TranslationVersionDto>> listVersions(@PathVariable String namespace) {
        List<TranslationVersionDto> versions = repository.findByNamespaceOrderByIdDesc(namespace).stream()
                .map(TranslationVersionDto::from)
                .toList();
        return ResponseEntity.ok(versions);
    }

    @PostMapping("/{namespace}/versions/{versionId}/restore")
    public ResponseEntity<TranslationOverrideDto> restoreVersion(
            @PathVariable String namespace,
            @PathVariable Long versionId,
            Authentication authentication) {
        Optional<TranslationOverrideVersion> original = repository.findById(versionId)
                .filter(version -> version.getNamespace().equals(namespace));
        if (original.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TranslationOverrideVersion restored = TranslationOverrideVersion.builder()
                .namespace(namespace)
                .contentJson(original.get().getContentJson())
                .createdBy(extractUsernameForAudit(authentication))
                .restoredFromId(original.get().getId())
                .build();
        TranslationOverrideVersion saved = repository.save(restored);
        log.info("Translation override for namespace '{}' restored to version {} by {} (new version {})",
                namespace, versionId, saved.getCreatedBy(), saved.getId());
        return ResponseEntity.ok(TranslationOverrideDto.from(saved));
    }

    /**
     * Counts the distinct leaf-key paths present across the pt and en
     * subtrees (union), so a key overridden in only one locale still counts
     * once. Arrays and scalars are treated as leaves.
     */
    @SuppressWarnings("unchecked")
    private static int countOverriddenKeys(Map<String, Object> content) {
        Set<String> paths = new HashSet<>();
        collectLeafPaths(content.get("pt"), "", paths);
        collectLeafPaths(content.get("en"), "", paths);
        return paths.size();
    }

    @SuppressWarnings("unchecked")
    private static void collectLeafPaths(Object node, String prefix, Set<String> out) {
        if (node instanceof Map<?, ?> map) {
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                String path = prefix.isEmpty() ? String.valueOf(entry.getKey()) : prefix + "." + entry.getKey();
                collectLeafPaths(entry.getValue(), path, out);
            }
        } else if (node != null) {
            out.add(prefix);
        }
    }
}
