package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.InfoSystemNavItem;

import java.util.UUID;

/**
 * DTO for a navigation card item on an information system page.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InfoSystemNavItemDto {

    private UUID    id;
    private String  title;
    private String  description;
    private String  href;
    private Boolean isExternal;
    private String  iconKey;
    private String  section;
    private Integer displayOrder;
    private Boolean enabled;

    /**
     * Source of this nav item: "database" (managed in backoffice) or "cms" (from Drupal CMS slot).
     * Database items are always first in the merged list; CMS items are appended after.
     */
    @Builder.Default
    private String source = "database";

    public static InfoSystemNavItemDto from(InfoSystemNavItem entity) {
        return InfoSystemNavItemDto.builder()
                .id(entity.getId())
                .title(entity.getTitle())
                .description(entity.getDescription())
                .href(entity.getHref())
                .isExternal(entity.getIsExternal())
                .iconKey(entity.getIconKey())
                .section(entity.getSection())
                .displayOrder(entity.getDisplayOrder())
                .enabled(entity.getEnabled())
                .source("database")
                .build();
    }

    /**
     * Creates a DTO from a CMS content item's mapped fields.
     * Expected field mapping keys: title, description, href, iconKey, isExternal.
     */
    public static InfoSystemNavItemDto fromCmsFields(java.util.Map<String, Object> fields, int displayOrder) {
        return InfoSystemNavItemDto.builder()
                .id(null) // CMS items have no database ID
                .title(fields.get("title") instanceof String s ? s : null)
                .description(fields.get("description") instanceof String s ? s : null)
                .href(fields.get("href") instanceof String s ? s : "#")
                .isExternal(fields.get("isExternal") instanceof Boolean b ? b : true)
                .iconKey(fields.get("iconKey") instanceof String s ? s : "link")
                .section(fields.get("section") instanceof String s ? s : null)
                .displayOrder(displayOrder)
                .enabled(true)
                .source("cms")
                .build();
    }
}