import { GetStaticPropsContext, GetServerSidePropsContext } from 'next';
import { mergeMessages } from '@/lib/mergeMessages';
import { getTranslationOverridesForLocale } from '@/lib/translationOverrides';

export async function getMessages(locale: string) {
  return (await import(`@/messages/${locale}.json`)).default;
}

export async function getI18nProps(context: GetStaticPropsContext | GetServerSidePropsContext, additionalProps = {}) {
  const locale = context.locale || 'pt';

  const [staticMessages, overrides] = await Promise.all([
    getMessages(locale),
    getTranslationOverridesForLocale(locale),
  ]);

  return {
    props: {
      messages: mergeMessages(staticMessages, overrides),
      ...additionalProps,
    },
  };
}
