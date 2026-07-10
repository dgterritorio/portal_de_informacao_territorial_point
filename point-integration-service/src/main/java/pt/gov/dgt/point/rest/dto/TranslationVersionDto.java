package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;

import java.time.OffsetDateTime;

/**
 * One entry in a namespace's version history. {@code restoredFromId} is
 * non-null when this version was created by restoring an older one.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TranslationVersionDto {

    private Long id;
    private OffsetDateTime createdAt;
    private String createdBy;
    private Long restoredFromId;

    public static TranslationVersionDto from(TranslationOverrideVersion version) {
        return TranslationVersionDto.builder()
                .id(version.getId())
                .createdAt(version.getCreatedAt())
                .createdBy(version.getCreatedBy())
                .restoredFromId(version.getRestoredFromId())
                .build();
    }
}
