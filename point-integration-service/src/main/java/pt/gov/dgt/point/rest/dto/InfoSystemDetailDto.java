package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.InfoSystem;

import java.util.List;
import java.util.UUID;

/**
 * Full-detail DTO for an information system, including its navigation items.
 * Used by the public detail endpoint and the admin get/update endpoints.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InfoSystemDetailDto {

    private UUID    id;
    private String  slug;
    private String  acronym;
    private String  fullName;
    private String  description;
    private String  systemUrl;
    private String  logoSrc;
    private String  iconKey;
    private String  menuDescription;
    private Integer menuOrder;
    private Boolean menuEnabled;
    private Boolean pageEnabled;
    private String  slotId;
    private List<InfoSystemNavItemDto> navItems;

    public static InfoSystemDetailDto from(InfoSystem entity) {
        return InfoSystemDetailDto.builder()
                .id(entity.getId())
                .slug(entity.getSlug())
                .acronym(entity.getAcronym())
                .fullName(entity.getFullName())
                .description(entity.getDescription())
                .systemUrl(entity.getSystemUrl())
                .logoSrc(entity.getLogoSrc())
                .iconKey(entity.getIconKey())
                .menuDescription(entity.getMenuDescription())
                .menuOrder(entity.getMenuOrder())
                .menuEnabled(entity.getMenuEnabled())
                .pageEnabled(entity.getPageEnabled())
                .slotId(entity.getSlotId())
                .navItems(entity.getNavItems() != null
                        ? entity.getNavItems().stream().map(InfoSystemNavItemDto::from).toList()
                        : List.of())
                .build();
    }
}