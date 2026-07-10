package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CmsSetting;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CmsSettingRepository extends JpaRepository<CmsSetting, UUID> {

    /** Find a setting by key and locale. */
    Optional<CmsSetting> findByKeyAndLocale(String key, String locale);

    /** Find all settings for a given key across all locales. */
    java.util.List<CmsSetting> findByKey(String key);
}
