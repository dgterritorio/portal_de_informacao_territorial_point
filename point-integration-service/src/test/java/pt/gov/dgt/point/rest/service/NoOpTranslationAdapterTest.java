package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("NoOpTranslationAdapter")
class NoOpTranslationAdapterTest {

    private NoOpTranslationAdapter adapter;

    @BeforeEach
    void setUp() {
        adapter = new NoOpTranslationAdapter();
    }

    @Test
    @DisplayName("should return texts unchanged for any target language")
    void shouldReturnTextsUnchanged() {
        List<String> texts = List.of("Cartografia Oficial", "Ortofotomapa 2021");

        List<String> result = adapter.translateBatch(texts, "en");

        assertThat(result).isEqualTo(texts);
    }

    @Test
    @DisplayName("should return same list instance or equal list for Portuguese target")
    void shouldReturnSameForPortugueseTarget() {
        List<String> texts = List.of("Dados geográficos");

        List<String> result = adapter.translateBatch(texts, "pt");

        assertThat(result).isEqualTo(texts);
    }

    @Test
    @DisplayName("should handle empty list")
    void shouldHandleEmptyList() {
        List<String> result = adapter.translateBatch(List.of(), "en");

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("should handle single element list")
    void shouldHandleSingleElementList() {
        List<String> texts = List.of("Single text");

        List<String> result = adapter.translateBatch(texts, "fr");

        assertThat(result).hasSize(1);
        assertThat(result.get(0)).isEqualTo("Single text");
    }

    @Test
    @DisplayName("should preserve list order")
    void shouldPreserveListOrder() {
        List<String> texts = List.of("First", "Second", "Third");

        List<String> result = adapter.translateBatch(texts, "de");

        assertThat(result).containsExactly("First", "Second", "Third");
    }
}