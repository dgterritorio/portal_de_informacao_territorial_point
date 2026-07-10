import Document, {
  Html,
  Head,
  Main,
  NextScript,
  DocumentContext,
  DocumentInitialProps,
} from 'next/document';

/**
 * Custom Document — sets the correct `lang` attribute on <html> for every
 * locale so that WCAG 3.1.1 (Language of Page) is satisfied.
 *
 * Next.js i18n routing injects `this.props.locale` automatically; we fall back
 * to 'pt' (the default locale) when it is absent (e.g. during static export).
 */
export default class MyDocument extends Document {
  static async getInitialProps(ctx: DocumentContext): Promise<DocumentInitialProps> {
    return Document.getInitialProps(ctx);
  }

  render() {
    return (
      <Html lang={this.props.locale ?? 'pt'}>
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

