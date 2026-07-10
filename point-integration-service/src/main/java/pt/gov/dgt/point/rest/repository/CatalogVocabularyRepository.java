package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CatalogVocabulary;

import java.util.List;

/**
 * Spring Data JPA repository for {@link CatalogVocabulary} entities.
 * <p>
 * Provides lookup methods for vocabulary values by type, used by
 * {@link pt.gov.dgt.point.rest.service.CatalogResourceService} to serve
 * filter metadata endpoints and validate field values.
 */
@Repository
public interface CatalogVocabularyRepository extends JpaRepository<CatalogVocabulary, Long> {

    /**
     * Find all vocabulary entries of a given type, ordered by {@code sortOrder}.
     *
     * @param vocabularyType the vocabulary discriminator (e.g., "TIPO_CONTEUDO", "TEMAS")
     * @return ordered list of vocabulary entries
     */
    List<CatalogVocabulary> findByVocabularyTypeOrderBySortOrder(String vocabularyType);

    /**
     * Find all distinct vocabulary types present in the table.
     *
     * @return distinct vocabulary type strings
     */
    @org.springframework.data.jpa.repository.Query("SELECT DISTINCT v.vocabularyType FROM CatalogVocabulary v ORDER BY v.vocabularyType")
    List<String> findAllVocabularyTypes();

    /**
     * Find vocabulary entries of a given type whose value is in the provided set.
     * Used for batch validation of catalog resource field values.
     *
     * @param vocabularyType the vocabulary discriminator
     * @param values         the set of values to look up
     * @return matching vocabulary entries
     */
    List<CatalogVocabulary> findByVocabularyTypeAndValueIn(String vocabularyType, List<String> values);
}
