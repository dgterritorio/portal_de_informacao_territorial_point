package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.InfoSystem;

import java.util.UUID;

/**
 * Lightweight DTO for information system list/menu responses.
 * Used by the public menu endpoint and the admin list endpoint.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InfoSystemDto {

    private UUID    id;
    private String  slug;
    private String  acronym;
    private String  fullName;
    private String  menuDescription;
    private Integer menuOrder;
    private Boolean menuEnabled;
    private Boolean pageEnabled;

    public static InfoSystemDto from(InfoSystem entity) {
        return InfoSystemDto.builder()
                .id(entity.getId())
                .slug(entity.getSlug())
                .acronym(entity.getAcronym())
                .fullName(entity.getFullName())
                .menuDescription(entity.getMenuDescription())
                .menuOrder(entity.getMenuOrder())
                .menuEnabled(entity.getMenuEnabled())
                .pageEnabled(entity.getPageEnabled())
                .build();
    }
}