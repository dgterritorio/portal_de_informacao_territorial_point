package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import pt.gov.dgt.point.rest.dto.CatalogImageDto;
import pt.gov.dgt.point.rest.entity.CatalogImage;
import pt.gov.dgt.point.rest.repository.CatalogImageRepository;

import java.io.IOException;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class CatalogImageService {

    private static final long MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp"
    );

    private final CatalogImageRepository repository;

    @Transactional(readOnly = true)
    public Page<CatalogImageDto> list(int page, int size) {
        return repository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(this::toDto);
    }

    @Transactional
    public CatalogImageDto upload(MultipartFile file, String username) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File exceeds maximum size of 2 MB");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Unsupported file type: " + contentType + ". Allowed: JPEG, PNG, WebP");
        }

        CatalogImage image = CatalogImage.builder()
                .originalFilename(file.getOriginalFilename())
                .contentType(contentType)
                .fileSizeBytes(file.getSize())
                .imageData(file.getBytes())
                .createdBy(username)
                .build();

        CatalogImage saved = repository.save(image);
        log.info("Uploaded catalog image: {} ({} bytes, by {})", saved.getId(), saved.getFileSizeBytes(), username);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public CatalogImage getImageWithData(UUID id) {
        CatalogImage image = repository.findByIdWithData(id);
        if (image == null) {
            throw new IllegalArgumentException("Catalog image not found: " + id);
        }
        return image;
    }

    @Transactional(readOnly = true)
    public CatalogImageDto getById(UUID id) {
        CatalogImage image = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Catalog image not found: " + id));
        return toDto(image);
    }

    @Transactional
    public void delete(UUID id) {
        if (!repository.existsById(id)) {
            throw new IllegalArgumentException("Catalog image not found: " + id);
        }
        repository.deleteById(id);
        log.info("Deleted catalog image: {}", id);
    }

    private CatalogImageDto toDto(CatalogImage image) {
        return CatalogImageDto.builder()
                .id(image.getId())
                .originalFilename(image.getOriginalFilename())
                .contentType(image.getContentType())
                .fileSizeBytes(image.getFileSizeBytes())
                .createdAt(image.getCreatedAt())
                .createdBy(image.getCreatedBy())
                .build();
    }
}
