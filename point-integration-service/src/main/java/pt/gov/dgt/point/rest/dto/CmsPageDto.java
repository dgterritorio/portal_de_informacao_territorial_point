package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.CmsPage;

import java.util.UUID;

/**
 * Data transfer object for a CMS page — public-facing representation
 * of a {@link CmsPage} entity, safe to serialise over the API.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsPageDto {

    private UUID    id;
    private String  slug;
    private String  pageTitle;
    private String  slotId;
    private String  itemId;
    private String  sourceUrl;
    private String  navLabel;
    private Integer navOrder;
    private Boolean navEnabled;
    private Boolean enabled;

    public static CmsPageDto from(CmsPage page) {
        return CmsPageDto.builder()
                .id(page.getId())
                .slug(page.getSlug())
                .pageTitle(page.getPageTitle())
                .slotId(page.getSlotId())
                .itemId(page.getItemId())
                .sourceUrl(page.getSourceUrl())
                .navLabel(page.getNavLabel())
                .navOrder(page.getNavOrder())
                .navEnabled(page.getNavEnabled())
                .enabled(page.getEnabled())
                .build();
    }
}
