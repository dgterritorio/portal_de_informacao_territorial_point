package pt.gov.dgt.point.rest.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * No-operation {@link TranslationPort} adapter — active by default when no
 * translation provider is configured ({@code translation.provider} is absent
 * or set to {@code noop}).
 * <p>
 * Returns the source texts unchanged. Navigation items will remain in
 * Portuguese for all locales in this mode.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "translation.provider", havingValue = "noop", matchIfMissing = true)
public class NoOpTranslationAdapter implements TranslationPort {

    @Override
    public List<String> translateBatch(List<String> texts, String targetLang) {
        log.debug("NoOpTranslationAdapter: returning {} texts untranslated (targetLang={})",
                texts.size(), targetLang);
        return texts;
    }
}

