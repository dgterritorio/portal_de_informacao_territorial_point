package pt.gov.dgt.point.rest.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO representing the full response for a CMS content slot.
 * Same structure for every slot — the frontend uses {@code rendererHint}
 * to decide which component to render.
 * <p>
 * The {@code diagnostics} field is only populated during admin preview calls
 * and is omitted from public responses.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class CmsSlotResponse {

    private String slotId;
    private String rendererHint;
    private int page;
    private int size;
    private long totalItems;
    private List<CmsContentItem> items;

    /** Populated only during preview — omitted from public responses. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Diagnostics diagnostics;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Diagnostics {
        /** The exact URL that was called on the CMS source (with all active filters). */
        private String sourceUrl;
        /** HTTP status returned by the CMS source (null if connection failed). */
        private Integer httpStatus;
        /** Error message if the request failed or returned an unexpected response. */
        @JsonInclude(JsonInclude.Include.NON_NULL)
        private String error;
        /** Number of raw items returned by the CMS before field mapping. */
        private Integer rawItemCount;
        /**
         * Total items of this content type that exist in the source regardless of any
         * filters (status, langcode). Only populated in preview when {@code rawItemCount == 0}.
         * <ul>
         *   <li>null  — probe not attempted (items were returned, or an error occurred)</li>
         *   <li>0     — content type does not exist or source has no content of this type</li>
         *   <li>&gt;0 — content exists but is excluded by the active filters
         *               (likely unpublished or wrong langcode)</li>
         * </ul>
         */
        @JsonInclude(JsonInclude.Include.NON_NULL)
        private Long totalInSource;
        /** Human-readable interpretation derived from the other diagnostic fields. */
        @JsonInclude(JsonInclude.Include.NON_NULL)
        private String hint;
    }
}

