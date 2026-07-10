package pt.gov.dgt.point.rest.service;

import java.util.List;

/**
 * Port for translating text strings to a target language.
 * <p>
 * Three adapters are provided:
 * <ul>
 *   <li>{@link NoOpTranslationAdapter} – active when {@code translation.provider=noop}
 *       (or unset); returns the original texts unchanged.</li>
 *   <li>{@link DeepLTranslationAdapter} – active when
 *       {@code translation.provider=deepl}; calls the DeepL REST API.</li>
 *   <li>{@link MistralTranslationAdapter} – active when
 *       {@code translation.provider=mistral}; calls the Mistral chat completions
 *       API with a DGT-specific system prompt for consistent institutional
 *       terminology.</li>
 * </ul>
 * Implementations must be thread-safe (they are Spring singletons).
 */
public interface TranslationPort {

    /**
     * Translates a batch of texts from Portuguese to {@code targetLang}
     * in a single call.
     *
     * @param texts      source texts (must not be null; may be empty)
     * @param targetLang BCP-47 base language code, e.g. {@code "en"}, {@code "fr"}
     * @return translated texts in the same order; never null; same size as input.
     *         On any failure implementations must return the original {@code texts}.
     */
    List<String> translateBatch(List<String> texts, String targetLang);
}

