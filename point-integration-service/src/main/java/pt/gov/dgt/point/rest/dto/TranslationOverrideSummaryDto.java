package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

/**
 * Summary of a namespace's current override, used to render the list of
 * namespaces in the backoffice translation editor (without sending the full
 * override content for every namespace).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TranslationOverrideSummaryDto {

    private String namespace;
    private int keyCount;
    private OffsetDateTime updatedAt;
    private String updatedBy;
}
