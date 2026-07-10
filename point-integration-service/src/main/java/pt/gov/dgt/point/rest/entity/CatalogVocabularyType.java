// ... existing code ...
package pt.gov.dgt.point.rest.entity;

/**
 * Enum representing the valid vocabulary types for catalog resource classification.
 * Each type corresponds to a row set in the catalog_vocabularies database table.
 */
public enum CatalogVocabularyType {

    TIPO_CONTEUDO("TIPO_CONTEUDO"),
    AMBITO_TERRITORIAL("AMBITO_TERRITORIAL"),
    TEMAS("TEMAS"),
    SISTEMAS_FONTE("SISTEMAS_FONTE"),
    PUBLICOS_ALVO("PUBLICOS_ALVO");

    private final String value;

    CatalogVocabularyType(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }
}