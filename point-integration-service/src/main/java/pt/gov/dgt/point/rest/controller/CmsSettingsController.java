package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.CmsSettingDto;
import pt.gov.dgt.point.rest.repository.CmsSettingRepository;

/**
 * Public REST controller exposing CMS settings (e.g. content dropdown label).
 */
@Slf4j
@RestController
@RequestMapping("/api/cms/settings")
@RequiredArgsConstructor
public class CmsSettingsController {

    private final CmsSettingRepository settingRepository;

    /**
     * Get a CMS setting value for a given key and locale.
     * Falls back to "pt" if locale is not provided.
     */
    @GetMapping
    public ResponseEntity<CmsSettingDto> getSetting(
            @RequestParam(defaultValue = "contentDropdownLabel") String key,
            @RequestParam(defaultValue = "pt") String locale) {
        return settingRepository.findByKeyAndLocale(key, locale)
                .map(CmsSettingDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.ok(
                        CmsSettingDto.builder().key(key).locale(locale).value(null).build()));
    }
}
