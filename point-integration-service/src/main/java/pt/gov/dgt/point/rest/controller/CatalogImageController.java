package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import pt.gov.dgt.point.rest.dto.CatalogImageDto;
import pt.gov.dgt.point.rest.entity.CatalogImage;
import pt.gov.dgt.point.rest.service.CatalogImageService;

import java.io.IOException;
import java.util.UUID;

/**
 * Admin REST controller for catalog image management.
 * Stores images in the database (BYTEA) — no filesystem dependencies.
 * Used by the backoffice to upload and manage thumbnail images for catalog resources.
 */
@Slf4j
@RestController
@RequestMapping("/api/admin/catalog/images")
@RequiredArgsConstructor
public class CatalogImageController {

    private static final String USERNAME_UNAVAILABLE = "unknown";

    private final CatalogImageService service;

    /**
     * List uploaded images (metadata only, no binary data).
     */
    @GetMapping
    public ResponseEntity<Page<CatalogImageDto>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        log.debug("Admin: Listing catalog images (page: {}, size: {})", page, size);
        return ResponseEntity.ok(service.list(page, size));
    }

    /**
     * Upload a new image (max 2 MB, JPEG/PNG/WebP only).
     */
    @PostMapping("/upload")
    public ResponseEntity<CatalogImageDto> upload(
            Authentication authentication,
            @RequestParam("file") MultipartFile file) {
        String username = extractUsername(authentication);
        log.info("Admin: Uploading catalog image (user: {}, file: {}, size: {})",
                username, file.getOriginalFilename(), file.getSize());
        try {
            CatalogImageDto dto = service.upload(file, username);
            return ResponseEntity.status(HttpStatus.CREATED).body(dto);
        } catch (IllegalArgumentException e) {
            log.warn("Admin: Invalid image upload: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (IOException e) {
            log.error("Admin: Failed to read image file", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Get image metadata (no binary data).
     */
    @GetMapping("/{id}")
    public ResponseEntity<CatalogImageDto> getById(@PathVariable UUID id) {
        log.debug("Admin: Getting catalog image metadata: {}", id);
        try {
            return ResponseEntity.ok(service.getById(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Serve the raw image bytes with correct content type.
     * This endpoint can be public (used by the frontend to display images).
     */
    @GetMapping("/{id}/file")
    public ResponseEntity<byte[]> getFile(@PathVariable UUID id) {
        log.debug("Serving catalog image file: {}", id);
        try {
            CatalogImage image = service.getImageWithData(id);
            byte[] data = image.getImageData();
            if (data == null || data.length == 0) {
                return ResponseEntity.notFound().build();
            }
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(image.getContentType()));
            headers.setContentLength(data.length);
            headers.setCacheControl("public, max-age=86400");
            return new ResponseEntity<>(data, headers, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Delete an image.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        log.info("Admin: Deleting catalog image: {}", id);
        try {
            service.delete(id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    private String extractUsername(Authentication authentication) {
        if (authentication != null && authentication.getName() != null) {
            return authentication.getName();
        }
        return USERNAME_UNAVAILABLE;
    }
}
