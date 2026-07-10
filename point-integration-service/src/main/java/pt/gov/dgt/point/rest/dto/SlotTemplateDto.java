package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * A predefined slot configuration template that pre-fills field mappings
 * and other slot properties for common content types.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SlotTemplateDto {

    private String id;
    private String label;
    private String contentType;
    private String rendererHint;
    private String langcodeStrategy;
    private Integer cacheTtlSeconds;
    private Boolean filterPublished;
    private Map<String, Object> fieldMapping;
    private Map<String, String> queryFilters;
}