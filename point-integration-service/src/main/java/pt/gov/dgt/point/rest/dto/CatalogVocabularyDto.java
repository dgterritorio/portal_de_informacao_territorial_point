package pt.gov.dgt.point.rest.dto;

/**
 * Lightweight DTO representing a single vocabulary term from the
 * {@code catalog_vocabularies} table.
 * <p>
 * Carries the vocabulary type discriminator, the internal value stored in
 * catalog resource columns, and i18n display labels for Portuguese and English.
 * Returned by filter metadata endpoints so both backoffice and public frontends
 * can render localized dropdowns without hardcoding labels.
 *
 * @param vocabularyType the vocabulary category (e.g., "TIPO_CONTEUDO", "TEMAS")
 * @param value          the internal value stored in catalog_resources columns
 * @param labelPt        human-readable label in Portuguese
 * @param labelEn        human-readable label in English
 */
public record CatalogVocabularyDto(
        String vocabularyType,
        String value,
        String labelPt,
        String labelEn
) {
    /**
     * Factory method to create a DTO from a {@link pt.gov.dgt.point.rest.entity.CatalogVocabulary} entity.
     *
     * @param entity the JPA entity
     * @return a new DTO with the same data
     */
    public static CatalogVocabularyDto from(pt.gov.dgt.point.rest.entity.CatalogVocabulary entity) {
        return new CatalogVocabularyDto(
                entity.getVocabularyType(),
                entity.getValue(),
                entity.getLabelPt(),
                entity.getLabelEn()
        );
    }
}
