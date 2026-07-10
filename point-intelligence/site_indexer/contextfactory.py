"""
Custom Scrapy TLS context factory that disables certificate verification.

Government subdomains (e.g. catalogosnig.dgterritorio.gov.pt) serve certificates
issued for the apex domain, causing OpenSSL DNSMismatch errors. This factory tells
Twisted/OpenSSL to accept any certificate so crawling can continue uninterrupted.

Usage (settings.py):
    DOWNLOADER_CLIENTCONTEXTFACTORY = 'site_indexer.contextfactory.NoVerifySSLContextFactory'
"""

from OpenSSL import SSL
from scrapy.core.downloader.contextfactory import ScrapyClientContextFactory


class NoVerifySSLContextFactory(ScrapyClientContextFactory):
    """A TLS context factory that accepts all certificates (no verification).

    Overrides ``getContext()`` — the method that ``creatorForNetloc`` calls
    directly — rather than ``getCertificateOptions()``.  The parent's
    ``getCertificateOptions`` expects a Twisted CertificateOptions object back
    (so it can call ``.getContext()`` on it), which is a different API from the
    raw ``SSL.Context`` we need here.  Overriding at the ``getContext`` level
    avoids both the API mismatch and the ``_ssl_method`` name collision
    (``ScrapyClientContextFactory`` already has ``_ssl_method = SSL.TLS_METHOD``
    as a class-level integer attribute, which shadows a same-named method).
    """

    def getContext(self, hostname=None, port=None):
        """Return an SSL context with all certificate verification disabled."""
        for attr in ('TLS_METHOD', 'TLSv1_2_METHOD', 'SSLv23_METHOD'):
            if hasattr(SSL, attr):
                method = getattr(SSL, attr)
                break
        else:
            raise RuntimeError('No suitable TLS method found in pyOpenSSL')

        ctx = SSL.Context(method)
        ctx.set_verify(SSL.VERIFY_NONE, lambda conn, cert, errnum, depth, ok: True)
        return ctx

