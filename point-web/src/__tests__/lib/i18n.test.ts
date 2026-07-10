import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/translationOverrides', () => ({
  getTranslationOverridesForLocale: vi.fn(),
}));

import { getI18nProps } from '@/lib/i18n';
import { getTranslationOverridesForLocale } from '@/lib/translationOverrides';

describe('getI18nProps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merges translation overrides on top of the static catalog for the requested locale', async () => {
    (getTranslationOverridesForLocale as ReturnType<typeof vi.fn>).mockResolvedValue({
      footer: { title: 'Rodapé Personalizado' },
    });

    const result = await getI18nProps({ locale: 'pt' } as any);

    expect(getTranslationOverridesForLocale).toHaveBeenCalledWith('pt');
    const footer = result.props.messages.footer as Record<string, unknown>;
    expect(footer.title).toBe('Rodapé Personalizado');
    // Static keys not present in the override are preserved
    expect(footer).toHaveProperty('copyright');
    expect(result.props.messages).toHaveProperty('header');
  });

  it('falls back to the static catalog untouched when there are no overrides', async () => {
    (getTranslationOverridesForLocale as ReturnType<typeof vi.fn>).mockResolvedValue({});

    const result = await getI18nProps({ locale: 'en' } as any);

    expect(result.props.messages).toHaveProperty('footer');
    expect(result.props.messages.footer as Record<string, unknown>).not.toHaveProperty('title', 'Rodapé Personalizado');
  });

  it('passes through additionalProps untouched', async () => {
    (getTranslationOverridesForLocale as ReturnType<typeof vi.fn>).mockResolvedValue({});

    const result = await getI18nProps({ locale: 'pt' } as any, { extra: 'value' });

    expect((result.props as Record<string, unknown>).extra).toBe('value');
  });
});
