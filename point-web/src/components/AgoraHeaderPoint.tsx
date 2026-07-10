import React, {useState, useRef, useEffect} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {useRouter} from 'next/router';
import {useTranslations} from 'next-intl';
import {useLogo} from '@/contexts/LogoContext';
import LanguageSwitcher from './LanguageSwitcher';
import {useAuth} from '@/contexts/AuthContext';
import {MessageNotification} from './MessageNotification';
import {isActivePath, navItemClass, navTextClass} from './AgoraHeaderPoint.utils';
import {useCmsPages} from '@/hooks/useCmsPages';
import {useInfoSystems} from '@/hooks/useInfoSystems';

const DGT_SLUG_PREFIX = 'dgt/';

/** Scroll threshold (px) at which the floating nav switches to opaque sticky. */
const SCROLL_THRESHOLD = 30;

export const AgoraHeaderPoint: React.FC = () => {
  const t = useTranslations('header');
  const tAuth = useTranslations('auth');
  const router = useRouter();
  const {user, isAuthenticated, login, logout} = useAuth();
  const { pages: cmsPages, contentDropdownLabel } = useCmsPages();
  const { systems: infoSystems } = useInfoSystems();
  const [platformMenuOpen, setPlatformMenuOpen] = useState(false);
  const platformMenuRef = useRef<HTMLDivElement>(null);
  const [openDataMenuOpen, setOpenDataMenuOpen] = useState(false);
  const openDataMenuRef = useRef<HTMLDivElement>(null);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const helpMenuRef = useRef<HTMLDivElement>(null);
  const [contentMenuOpen, setContentMenuOpen] = useState(false);
  const contentMenuRef = useRef<HTMLDivElement>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(true);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [logoHidden, setLogoHidden] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (platformMenuRef.current && !platformMenuRef.current.contains(event.target as Node)) {
        setPlatformMenuOpen(false);
      }
      if (openDataMenuRef.current && !openDataMenuRef.current.contains(event.target as Node)) {
        setOpenDataMenuOpen(false);
      }
      if (helpMenuRef.current && !helpMenuRef.current.contains(event.target as Node)) {
        setHelpMenuOpen(false);
      }
      if (contentMenuRef.current && !contentMenuRef.current.contains(event.target as Node)) {
        setContentMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const checkOverlap = () => {
      if (!logoRef.current || !navRef.current) return;
      const logoRight = logoRef.current.getBoundingClientRect().right;
      const navLeft = navRef.current.getBoundingClientRect().left;
      setLogoHidden(logoRight + 8 >= navLeft);
    };
    const ro = new ResizeObserver(checkOverlap);
    ro.observe(document.documentElement);
    checkOverlap();
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setFloating(window.scrollY <= SCROLL_THRESHOLD);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = (path: string) => isActivePath(router.pathname, path);
  const { logoSrc } = useLogo();

  // Check if current route is under the "Sistemas de Informação" dropdown
  // Dynamic check based on API-driven system slugs, plus fallback for legacy routes
  const legacySystemPaths = ['/snig', '/snic', '/snit', '/smos', '/intelligt'];
  const dynamicSystemPaths = infoSystems
    .filter((s) => !['intergeopt'].includes(s.slug))
    .map((s) => `/sistemas/${s.slug}`);
  const isSystemPath = [...legacySystemPaths, ...dynamicSystemPaths].some(
    (p) => isActivePath(router.pathname, p)
  );

  // Check if current route is under the "Dados Abertos e Interoperáveis" dropdown
  // Only external links remain — no internal paths to track
  const isOpenDataPath = false;

  // Check if current route is under the "Ajuda" dropdown
  const isHelpPath = ['/ajuda', '/faq'].some((p) => isActivePath(router.pathname, p));

  const isExternalContentPath = ['/dgt'].some(
      (p) => isActivePath(router.pathname, p)
  );

  const chevron = (open: boolean) => (
    <svg
      className={`ml-1 w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );

  const extLink = 'block px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors';
  const intLink = 'block px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors';

  return (
    <div data-testid="agora-header-point" className="sticky top-16 z-40">
      {/* Solid primary-600 background — fades in on scroll */}
      <div className={`absolute inset-0 z-0 bg-primary-600 pointer-events-none transition-opacity duration-500 ${floating ? 'opacity-0' : 'opacity-96'}`} />
      {/* Dark gradient when floating — ensures nav text contrast over hero image */}
      <div className={`absolute inset-0 z-0 bg-gradient-to-b from-black/60 to-transparent pointer-events-none transition-opacity duration-500 ${floating ? 'opacity-100' : 'opacity-0'}`} />

      {/* Page logo — absolutely positioned at the left page edge */}
      {logoSrc && (
        <Link ref={logoRef} href="/" aria-label={t('logoHomeLink')} className={`absolute left-4 sm:left-6 xl:left-8 top-[15px] hidden xl:flex items-center z-10 transition-opacity duration-150 ${logoHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          <Image
            src={logoSrc}
            alt=""
            width={300}
            height={76}
            className="h-14 w-auto object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
            priority
          />
        </Link>
      )}

      <div className="relative z-[1] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center Nh-[90px]">

          {/* ── Hamburger — visible only below xl ── */}
          <div className="xl:hidden" ref={mobileMenuRef}>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex items-center text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] hover:text-white/75 transition-colors"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
            {/* Mobile nav dropdown */}
            {mobileMenuOpen && (
              <div className="absolute left-0 right-0 top-full bg-white shadow-xl border border-gray-200 py-2 z-50 animate-fade-in max-h-[70vh] overflow-y-auto">
                <Link href="/" className={intLink} onClick={() => setMobileMenuOpen(false)}>{t('home')}</Link>
                <Link href="/mapa" className={intLink} onClick={() => setMobileMenuOpen(false)}>{t('map')}</Link>
                <Link href="/observatorio" className={intLink} onClick={() => setMobileMenuOpen(false)}>{t('observatorio')}</Link>

                {/* Sistemas */}
                <div className="border-t border-gray-100 pt-2 mt-2">
                  <div className="px-4 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('systems')}</div>
                  {infoSystems.filter((s) => !['intergeopt'].includes(s.slug)).length > 0 ? (
                    infoSystems.filter((s) => !['intergeopt'].includes(s.slug)).map((sys) => (
                      <Link key={sys.id} href={`/sistemas/${sys.slug}`} className={intLink} onClick={() => setMobileMenuOpen(false)}>
                        <div className="font-semibold">{sys.acronym}</div>
                        {sys.menuDescription && <div className="text-xs text-gray-600 mt-0.5">{sys.menuDescription}</div>}
                      </Link>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-sm text-gray-500">—</div>
                  )}
                </div>

                {/* Centro de Dados */}
                <div className="border-t border-gray-100 pt-2 mt-2">
                  <div className="px-4 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('openData')}</div>
                  <a href="https://cdd.dgterritorio.gov.pt/dgt-fe" target="_blank" rel="noopener noreferrer" className={intLink} onClick={() => setMobileMenuOpen(false)}>
                    <div className="font-semibold">Centro de Dados</div>
                    <div className="text-xs text-gray-600 mt-0.5">Serviço de descarregamento de dados abertos da DGT</div>
                  </a>
                  <a href="https://ogcapi.dgterritorio.gov.pt/" target="_blank" rel="noopener noreferrer" className={intLink} onClick={() => setMobileMenuOpen(false)}>
                    <div className="font-semibold">InterGeoPT</div>
                    <div className="text-xs text-gray-600 mt-0.5">Serviço OGC API de dados abertos da DGT</div>
                  </a>
                </div>

                {/* Conteúdo */}
                {cmsPages.length > 0 && (
                  <div className="border-t border-gray-100 pt-2 mt-2">
                    <div className="px-4 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">{contentDropdownLabel ?? t('content')}</div>
                    {cmsPages.map((page) => {
                      const slugPart = page.slug.startsWith(DGT_SLUG_PREFIX) ? page.slug.slice(DGT_SLUG_PREFIX.length) : page.slug;
                      const href = `/${DGT_SLUG_PREFIX}${slugPart}`;
                      return (
                        <Link key={page.id} href={href} className={intLink} onClick={() => setMobileMenuOpen(false)}>
                          {page.navLabel ?? page.pageTitle}
                        </Link>
                      );
                    })}
                  </div>
                )}

                {/* Ajuda */}
                <div className="border-t border-gray-100 pt-2 mt-2">
                  <div className="px-4 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('help')}</div>
                  <a href="https://www.dgterritorio.gov.pt/dados-abertos/manuais-e-guias-de-apoio" target="_blank" rel="noopener noreferrer" className={intLink} onClick={() => setMobileMenuOpen(false)}>
                    <div className="text-xs text-gray-600 mt-0.5">{t('manuals')}</div>
                  </a>
                  <a href="https://www.dgterritorio.gov.pt/dados-abertos/codigos-epsg" target="_blank" rel="noopener noreferrer" className={intLink} onClick={() => setMobileMenuOpen(false)}>
                    {t('epsgcodes')}
                  </a>
                  <Link href="/faq" className={intLink} onClick={() => setMobileMenuOpen(false)}>FAQ</Link>
                </div>
              </div>
            )}
          </div>

          {/* Spacer — reserves logo width in flex flow on desktop to prevent overlap */}
          <div className="hidden xl:block flex-shrink-0" aria-hidden="true" />

          {/* Desktop nav — visible only on xl+ screens */}
          <nav ref={navRef} className="hidden xl:flex items-center">

          {/* Início */}
          <Link href="/" className={navItemClass(isActive('/'), floating)}>
            <span className={navTextClass(isActive('/'))}>{t('home')}</span>
          </Link>

          {/* Mapa */}
          <Link href="/mapa" className={navItemClass(isActive('/mapa'), floating)}>
            <span className={navTextClass(isActive('/mapa'))}>{t('map')}</span>
          </Link>

          {/* Observatório */}
          <Link href="/observatorio" className={navItemClass(isActive('/observatorio'), floating)}>
            <span className={navTextClass(isActive('/observatorio'))}>{t('observatorio')}</span>
          </Link>

          {/* Sistemas de Informação dropdown — API-driven */}
          <div className="relative flex items-center" ref={platformMenuRef}>
            <button
              onClick={() => setPlatformMenuOpen(!platformMenuOpen)}
              className={navItemClass(platformMenuOpen || isSystemPath, floating)}
            >
              <span className={navTextClass(platformMenuOpen || isSystemPath)}>{t('systems')}</span>{chevron(platformMenuOpen)}
            </button>
            {platformMenuOpen && (
              <div className="absolute left-0 top-full w-80 bg-white shadow-xl border border-gray-200 py-2 z-50 animate-fade-in max-h-96 overflow-y-auto rounded-lg">
                {infoSystems.filter((s) => !['intergeopt'].includes(s.slug)).length > 0 ? (
                  infoSystems.filter((s) => !['intergeopt'].includes(s.slug)).map((sys) => (
                    <Link
                      key={sys.id}
                      href={`/sistemas/${sys.slug}`}
                      className={intLink}
                      onClick={() => setPlatformMenuOpen(false)}
                    >
                      <div className="font-semibold">{sys.acronym}</div>
                      {sys.menuDescription && (
                        <div className="text-xs text-gray-600 mt-0.5">{sys.menuDescription}</div>
                      )}
                    </Link>
                  ))
                ) : (
                  <div className="px-4 py-2 text-sm text-gray-500">—</div>
                )}
              </div>
            )}
          </div>

          {/* Dados Abertos e Interoperáveis dropdown */}
          <div className="relative flex items-center" ref={openDataMenuRef}>
            <button
              onClick={() => setOpenDataMenuOpen(!openDataMenuOpen)}
              className={navItemClass(openDataMenuOpen || isOpenDataPath, floating)}
            >
              <span className={navTextClass(openDataMenuOpen || isOpenDataPath)}>{t('openData')}</span>{chevron(openDataMenuOpen)}
            </button>
            {openDataMenuOpen && (
              <div className="absolute left-0 top-full w-80 bg-white shadow-xl border border-gray-200 py-2 z-50 animate-fade-in max-h-96 overflow-y-auto rounded-lg">
                <a href="https://cdd.dgterritorio.gov.pt/dgt-fe" target="_blank" rel="noopener noreferrer" className={extLink} onClick={() => setOpenDataMenuOpen(false)}>
                  <div className="font-semibold">Centro de Dados</div>
                  <div className="text-xs text-gray-600 mt-0.5">Serviço de descarregamento de dados abertos da DGT</div>
                </a>
                <a href="https://ogcapi.dgterritorio.gov.pt/" target="_blank" rel="noopener noreferrer" className={extLink} onClick={() => setOpenDataMenuOpen(false)}>
                  <div className="font-semibold">InterGeoPT</div>
                  <div className="text-xs text-gray-600 mt-0.5">Serviço OGC API de dados abertos da DGT</div>
                </a>
              </div>
            )}
          </div>

          {/* Conteúdo dropdown — CMS-driven pages */}
          {cmsPages.length > 0 && (
              <div className="relative flex items-center" ref={contentMenuRef}>
                <button
                    onClick={() => setContentMenuOpen(!contentMenuOpen)}
                    className={navItemClass(contentMenuOpen || isExternalContentPath, floating)}
                >
                  <span className={navTextClass(contentMenuOpen || isExternalContentPath)}>{contentDropdownLabel ?? t('content')}</span>{chevron(contentMenuOpen)}
                </button>
                {contentMenuOpen && (
                    <div className="absolute left-0 top-full w-80 bg-white shadow-xl border border-gray-200 py-2 z-50 animate-fade-in max-h-96 overflow-y-auto rounded-lg">
                      {cmsPages.map((page) => {
                        const slugPart = page.slug.startsWith(DGT_SLUG_PREFIX)
                            ? page.slug.slice(DGT_SLUG_PREFIX.length)
                            : page.slug;
                        const href = `/${DGT_SLUG_PREFIX}${slugPart}`;
                        return (
                            <Link key={page.id} href={href} className={intLink} onClick={() => setContentMenuOpen(false)}>
                              {page.navLabel ?? page.pageTitle}
                            </Link>
                        );
                      })}
                    </div>
                )}
              </div>
          )}

          {/* Ajuda dropdown */}
          <div className="relative flex items-center" ref={helpMenuRef}>
            <button
              onClick={() => setHelpMenuOpen(!helpMenuOpen)}
              className={navItemClass(helpMenuOpen || isHelpPath, floating)}
            >
              <span className={navTextClass(helpMenuOpen || isHelpPath)}>{t('help')}</span>{chevron(helpMenuOpen)}
            </button>
            {helpMenuOpen && (
              <div className="absolute right-0 top-full w-48 bg-white shadow-xl border border-gray-200 py-2 z-50 animate-fade-in rounded-lg">
                <a href="https://www.dgterritorio.gov.pt/dados-abertos/manuais-e-guias-de-apoio" target="_blank" rel="noopener noreferrer" className={intLink} onClick={() => setMobileMenuOpen(false)}>
                 {t('manuals')}
                </a>
                <a href="https://www.dgterritorio.gov.pt/dados-abertos/codigos-epsg" target="_blank" rel="noopener noreferrer" className={intLink} onClick={() => setMobileMenuOpen(false)}>
                  {t('epsgcodes')}
                </a>
                <Link href="/faq" className={intLink} onClick={() => setHelpMenuOpen(false)}>FAQ</Link>
              </div>
            )}
          </div>

          </nav>

          {/* ── Spacer pushes utility items to the right ── */}
          <div className="flex-1" />

          {/* ── Utility items: language switcher, messages, auth ── */}
          <div className="flex items-center gap-4">
            <LanguageSwitcher variant="dark" />

            <MessageNotification variant="dark" />

            {isAuthenticated && user ? (
              <div className="relative h-[90px] flex items-center" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className={`flex items-center gap-1.5 text-xs transition-colors text-white hover:text-white/75 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="hidden sm:inline">{user.name || user.username}</span>
                  <svg className={`w-3 h-3 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full w-48 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 animate-fade-in">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="text-sm font-semibold text-gray-900">{user.name || user.username}</p>
                      {user.email && <p className="text-xs text-gray-600 mt-1">{user.email}</p>}
                    </div>
                    <Link href="/perfil" className={extLink} onClick={() => setUserMenuOpen(false)}>
                      {tAuth('tabPerfil')}
                    </Link>
                    <Link href="/marcadores" className={extLink} onClick={() => setUserMenuOpen(false)}>
                      {tAuth('tabMarcadores')}
                    </Link>
                    <button onClick={() => { setUserMenuOpen(false); logout(); }} className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                      {tAuth('logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button data-testid="login-button" onClick={login} className={`flex items-center gap-1.5 text-xs transition-colors text-white hover:text-white/75 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                {tAuth('login')}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
