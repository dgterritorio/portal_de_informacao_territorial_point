import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import { NextIntlClientProvider } from 'next-intl';
import { useRouter } from 'next/router';
import { useState, useRef, useEffect } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { LogoProvider } from '@/contexts/LogoContext';
import { UmamiScript } from '@/components/UmamiScript';
import { mergeMessages } from '@/lib/mergeMessages';

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  // Some pages (notably catch-all CMS routes like dgt/[...slug].tsx) receive
  // the full getServerSideProps return shape as pageProps, i.e.
  //   pageProps = { props: { messages: {...} } }
  // instead of the expected unwrapped
  //   pageProps = { messages: {...} }
  //
  // We handle both cases by extracting messages from either location.
  const nestedProps = (pageProps as Record<string, unknown>).props as Record<string, unknown> | undefined;
  const rawMessages: Record<string, unknown> | undefined =
    (pageProps as Record<string, unknown>).messages as Record<string, unknown> | undefined
    ?? nestedProps?.messages as Record<string, unknown> | undefined;

  // Initialize messages synchronously from pageProps on the very first render.
  // This guarantees NextIntlClientProvider always has translations from mount,
  // eliminating the undefined-ref race condition that caused raw i18n keys
  // to flash on direct page loads of catch-all CMS routes.
  //
  // On subsequent page transitions the useEffect merges new messages into
  // existing state, preserving namespaces from previously visited pages so
  // that a navigation whose getServerSideProps has not yet resolved never
  // leaves the provider with an empty messages object.
  const [messages, setMessages] = useState<Record<string, unknown>>(
    () => rawMessages ?? {}
  );

  const prevMessagesRef = useRef(pageProps.messages);

  useEffect(() => {
    if (
      pageProps.messages &&
      Object.keys(pageProps.messages).length > 0 &&
      pageProps.messages !== prevMessagesRef.current
    ) {
      prevMessagesRef.current = pageProps.messages;
      setMessages((prev) => mergeMessages(prev, pageProps.messages));
    }
  }, [pageProps.messages]);

  return (
    <LogoProvider>
    <AuthProvider>
      <NextIntlClientProvider
        locale={router.locale || 'pt'}
        messages={messages}
        timeZone="Europe/Lisbon"
      >
        <UmamiScript />
        <Component {...pageProps} />
      </NextIntlClientProvider>
    </AuthProvider>
    </LogoProvider>
  );
}

