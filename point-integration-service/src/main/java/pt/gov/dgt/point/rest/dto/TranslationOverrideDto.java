package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;

import java.time.OffsetDateTime;
import java.util.Map;

/**
 * Full override content for one namespace, as returned to the backoffice
 * after loading, saving, or restoring a version. {@code content} is shaped
 * like {@code {"pt": {...}, "en": {...}}}.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TranslationOverrideDto {

    private String namespace;
    private Map<String, Object> content;
    private OffsetDateTime updatedAt;
    private String updatedBy;

    public static TranslationOverrideDto from(TranslationOverrideVersion version) {
        return TranslationOverrideDto.builder()
                .namespace(version.getNamespace())
                .content(version.getContentJson())
                .updatedAt(version.getCreatedAt())
                .updatedBy(version.getCreatedBy())
                .build();
    }
}
