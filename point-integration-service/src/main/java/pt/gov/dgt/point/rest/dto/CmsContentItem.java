package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * DTO representing a single CMS content item after field mapping has been applied.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsContentItem {

    private String id;

    /**
     * Mapped fields — keys are the normalised output field names,
     * values are the extracted and type-converted values from the CMS source.
     */
    private Map<String, Object> fields;

    /**
     * Child items — used only for tree-structured content (e.g. menu-tree renderer hint).
     * Empty list for non-tree content.
     */
    @Builder.Default
    private List<CmsContentItem> children = List.of();
}

