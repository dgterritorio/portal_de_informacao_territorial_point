package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface RndgCatalogEntryRepository extends JpaRepository<RndgCatalogEntry, Long> {

    Optional<RndgCatalogEntry> findByUuid(String uuid);

    List<RndgCatalogEntry> findByUuidIn(Collection<String> uuids);

    List<RndgCatalogEntry> findByChangeDateAfter(LocalDate since);

    @Query("SELECT e FROM RndgCatalogEntry e WHERE e.topicCats LIKE %:topicCat%")
    Page<RndgCatalogEntry> findByTopicCatsContaining(@Param("topicCat") String topicCat, Pageable pageable);

    @Query("SELECT e FROM RndgCatalogEntry e WHERE e.inspireThemeUris LIKE %:themeUri%")
    Page<RndgCatalogEntry> findByInspireThemeUrisContaining(@Param("themeUri") String themeUri, Pageable pageable);

    /**
     * Find entries by optional filters.
     * Uses native SQL with explicit CAST to avoid PostgreSQL "text ~~ bytea" error
     * when parameters are null. The CAST ensures parameters are always treated as text.
     * Parentheses around the query OR conditions ensure proper precedence.
     * <p>
     * Note: Sorting is handled by Spring Data via the Pageable parameter.
     * The controller translates camelCase property names to snake_case column names
     * before passing the Pageable to this method, because native queries do not
     * perform automatic property-to-column name translation.
     */
    @Query(value = "SELECT * FROM rndg_catalog_entries e WHERE " +
           "(:topicCat IS NULL OR e.topic_cats LIKE CONCAT('%', CAST(:topicCat AS text), '%')) AND " +
           "(:themeUri IS NULL OR e.inspire_theme_uris LIKE CONCAT('%', CAST(:themeUri AS text), '%')) AND " +
           "(:query IS NULL OR (" +
           "  LOWER(CAST(e.title AS text)) LIKE LOWER(CONCAT('%', CAST(:query AS text), '%')) OR " +
           "  LOWER(CAST(e.default_abstract AS text)) LIKE LOWER(CONCAT('%', CAST(:query AS text), '%')) OR " +
           "  LOWER(CAST(e.org_name AS text)) LIKE LOWER(CONCAT('%', CAST(:query AS text), '%'))))",
           nativeQuery = true)
    @SuppressWarnings("deprecation")
    Page<RndgCatalogEntry> findByFilters(
        @Param("topicCat") String topicCat,
        @Param("themeUri") String themeUri,
        @Param("query") String query,
        Pageable pageable
    );

    @Query("SELECT DISTINCT e.topicCats FROM RndgCatalogEntry e WHERE e.topicCats IS NOT NULL")
    List<String> findDistinctTopicCats();

    @Query("SELECT DISTINCT e.inspireThemeUris FROM RndgCatalogEntry e WHERE e.inspireThemeUris IS NOT NULL")
    List<String> findDistinctInspireThemeUris();

    @Query("SELECT e.inspireThemeUris FROM RndgCatalogEntry e WHERE e.topicCats LIKE %:topicCat% AND e.inspireThemeUris IS NOT NULL")
    List<String> findInspireThemeUrisByTopicCat(@Param("topicCat") String topicCat);

    /**
     * Return the raw (comma-separated) topicCats values from entries whose changeDate
     * is on or after {@code since}. Used to compute recently-updated topic categories.
     */
    @Query("SELECT e.topicCats FROM RndgCatalogEntry e WHERE e.changeDate >= :since AND e.topicCats IS NOT NULL")
    List<String> findTopicCatsByChangeDateOnOrAfter(@Param("since") LocalDate since);
}

