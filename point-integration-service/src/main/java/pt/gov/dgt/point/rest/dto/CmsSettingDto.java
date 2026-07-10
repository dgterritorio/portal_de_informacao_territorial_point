package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.CmsSetting;

/**
 * DTO for a CMS setting — a per-locale key-value pair for global configuration.
 * Currently used for the content dropdown label in the header navigation.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsSettingDto {

    private String key;
    private String locale;
    private String value;

    /** Map an optional CmsSetting entity to a DTO, returning null if absent. */
    public static CmsSettingDto from(CmsSetting setting) {
        if (setting == null) return null;
        return CmsSettingDto.builder()
                .key(setting.getKey())
                .locale(setting.getLocale())
                .value(setting.getValue())
                .build();
    }
}
