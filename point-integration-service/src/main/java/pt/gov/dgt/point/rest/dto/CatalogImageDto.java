package pt.gov.dgt.point.rest.dto;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;
import java.util.UUID;

@Value
@Builder
public class CatalogImageDto {
    UUID id;
    String originalFilename;
    String contentType;
    Long fileSizeBytes;
    LocalDateTime createdAt;
    String createdBy;
}
