package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.HelpPage;

import java.time.OffsetDateTime;
import java.util.Map;

/**
 * Data transfer object for a help page — safe for JSON serialisation over the API.
 * <p>
 * The {@code contentJson} field is a raw map that serialises directly to the
 * JSONB content stored in the database. The client is responsible for selecting
 * the correct locale from the bilingual {@code {"pt": …, "en": …}} structure.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HelpPageDto {

    private String slug;
    private Map<String, Object> contentJson;
    private OffsetDateTime updatedAt;

    public static HelpPageDto from(HelpPage page) {
        return HelpPageDto.builder()
                .slug(page.getSlug())
                .contentJson(page.getContentJson())
                .updatedAt(page.getUpdatedAt())
                .build();
    }
}
