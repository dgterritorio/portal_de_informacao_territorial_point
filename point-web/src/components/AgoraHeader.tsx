import React, {useState, useEffect, useRef, useCallback} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {useRouter} from 'next/router';
import {AgoraHeaderPoint} from './AgoraHeaderPoint';
import {useDgtNavigation, DgtNavItem} from '@/hooks/useDgtNavigation';
import {isPortalHomeLink} from '@/lib/dgtNav';

interface AgoraHeaderProps {
  title?: string;
  subtitle?: string;
}

export const AgoraHeader: React.FC<AgoraHeaderProps> = ({title, subtitle}) => {
  const router = useRouter();
  const { items: dgtNavItems } = useDgtNavigation(router.locale);
  const [scrolled, setScrolled] = useState(false);
  const [openMenuTitle, setOpenMenuTitle] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileItem, setExpandedMobileItem] = useState<string | null>(null);
  const dgtNavRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Add scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dgtNavRef.current && !dgtNavRef.current.contains(event.target as Node)) {
        setOpenMenuTitle(null);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setOpenMenuTitle(null);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    const handleRouteChange = () => {
      setMobileMenuOpen(false);
      setExpandedMobileItem(null);
    };
    router.events.on('routeChangeStart', handleRouteChange);
    return () => router.events.off('routeChangeStart', handleRouteChange);
  }, [router]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const toggleMobileItem = useCallback((title: string) => {
    setExpandedMobileItem(prev => prev === title ? null : title);
  }, []);

  const isActive = (path: string) => {
    if (path === '/') {
      return router.pathname === '/';
    }
    return router.pathname.startsWith(path);
  };

  const navItemClass = (active: boolean) =>
    `flex items-center px-2 text-sm font-medium uppercase tracking-wide border-b-2 whitespace-nowrap transition-colors duration-200 ${
      active
        ? 'border-primary-600 text-primary-700'
        : 'border-transparent text-gray-700 hover:text-primary-600 hover:border-primary-300'
    }`;

  const chevron = (open: boolean) => (
    <svg className={`ml-1 w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );

  const extLink = 'block px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors';
  const mobileLink = 'block px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors';
  const mobileParentBtn = 'flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors';

  return (
    <>
      {/* Skip navigation — WCAG 2.4.1 */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-white focus:text-primary-700 focus:rounded focus:shadow-lg focus:text-sm focus:font-semibold"
      >
        Saltar para o conteúdo
      </a>

      {/* ── Tier 2: Logo + Navigation (sticky) ───────────────────────── */}
      <div data-testid="agora-header" ref={mobileMenuRef} className={`sticky top-0 z-50 bg-white border-b transition-shadow duration-300 ${scrolled ? 'shadow-md border-primary-100' : 'border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-stretch h-16">

            {/* Mobile hamburger — visible only below lg */}
            <div className="lg:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="flex items-center text-gray-700 hover:text-primary-600 transition-colors"
                aria-label={mobileMenuOpen ? 'Fechar menu de navegação DGT' : 'Abrir menu de navegação DGT'}
                aria-expanded={mobileMenuOpen}
                aria-controls="dgt-mobile-menu"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>

            {/* Logo */}
            <Link href="/" className="w-40 flex items-center justify-center flex-shrink-0">
              <Image src="/images/logos/Logo_dgt.png" alt="DGT - Direção-Geral do Território" width={160} height={48} className="h-11 w-auto object-contain" priority />
            </Link>

            {/* Desktop nav — visible only on lg+ screens */}
            <nav className="hidden lg:flex items-stretch flex-1" aria-label="Navegação DGT">

              {/* ── Divider between platform nav and DGT nav ── */}
              <div className="flex items-center px-1">
                <div className="h-5 w-px bg-gray-300" />
              </div>

              {/* DGT navigation — dynamically fetched from dgterritorio.gov.pt */}
              <div className="flex items-stretch" ref={dgtNavRef}>
                {dgtNavItems.map((item: DgtNavItem) => (
                  <div key={item.title} className="relative flex items-stretch">
                    {item.children && item.children.length > 0 ? (
                      <>
                        <button
                          onClick={() => setOpenMenuTitle(openMenuTitle === item.title ? null : item.title)}
                          className={navItemClass(openMenuTitle === item.title)}
                        >
                          {item.title}{chevron(openMenuTitle === item.title)}
                        </button>
                        {openMenuTitle === item.title && (
                          <div className="absolute left-0 top-full min-w-52 bg-white shadow-xl border border-gray-200 py-2 z-50 animate-fade-in">
                            {item.children.map((child: DgtNavItem) => (
                              <a key={child.url} href={child.url} target="_blank" rel="noopener noreferrer" className={extLink}>
                                {child.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </>
                    ) : isPortalHomeLink(item) ? (
                      <Link href="/" className={navItemClass(isActive('/'))} aria-current={isActive('/') ? 'page' : undefined}>
                        {item.title}
                      </Link>
                    ) : (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className={navItemClass(false)}>
                        {item.title}
                      </a>
                    )}
                  </div>
                ))}
              </div>

            </nav>

          </div>
        </div>

        {/* ── Mobile DGT navigation dropdown ── */}
        {mobileMenuOpen && (
          <div
            id="dgt-mobile-menu"
            role="navigation"
            aria-label="Navegação DGT"
            className="lg:hidden border-t border-gray-200 bg-white shadow-lg animate-fade-in max-h-[70vh] overflow-y-auto"
          >
            {dgtNavItems.length === 0 ? (
              <div className="px-4 py-3 text-sm text-gray-500">A carregar…</div>
            ) : (
              dgtNavItems.map((item: DgtNavItem) => (
                <div key={item.title}>
                  {item.children && item.children.length > 0 ? (
                    <>
                      <button
                        onClick={() => toggleMobileItem(item.title)}
                        className={mobileParentBtn}
                        aria-expanded={expandedMobileItem === item.title}
                      >
                        <span>{item.title}</span>
                        {chevron(expandedMobileItem === item.title)}
                      </button>
                      {expandedMobileItem === item.title && (
                        <div className="bg-gray-50">
                          {item.children.map((child: DgtNavItem) => (
                            <a
                              key={child.url}
                              href={child.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`${mobileLink} pl-8`}
                            >
                              {child.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </>
                  ) : isPortalHomeLink(item) ? (
                    <Link
                      href="/"
                      className={mobileLink}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={mobileLink}
                    >
                      {item.title}
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ── Tier 3: PoInT platform navigation (floats over hero, transparent bg) ── */}
      <AgoraHeaderPoint />
    </>
  );
};
