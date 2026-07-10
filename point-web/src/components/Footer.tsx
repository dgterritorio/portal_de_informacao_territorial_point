import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { FooterLogos } from './FooterLogos';

export const Footer: React.FC = () => {
  const tFooter = useTranslations('footer');
  const tHeader = useTranslations('header');

  return (
    <footer data-testid="footer" className="relative bg-primary-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Links */}
        <nav className="flex flex-wrap justify-center gap-6 mb-6">
          <a href="https://www.dgterritorio.gov.pt/denuncias" className="text-xs font-bold uppercase text-white hover:text-white/80 transition-colors">
            {tFooter('whistleblowing')}
          </a>
          <a href="https://www.dgterritorio.gov.pt/Condicoes-de-utilizacao" className="text-xs font-bold uppercase text-white hover:text-white/80 transition-colors">
            {tFooter('usageConditions')}
          </a>
          <a href="https://www.dgterritorio.gov.pt/politica-protecao-dados-pessoais" className="text-xs font-bold uppercase text-white hover:text-white/80 transition-colors">
            {tFooter('dataProtection')}
          </a>
          <a href="https://www.dgterritorio.gov.pt/acessibilidade" className="text-xs font-bold uppercase text-white hover:text-white/80 transition-colors">
            {tFooter('accessibility')}
          </a>
          <a href="https://www.dgterritorio.gov.pt/e-DGterritorio" className="text-xs font-bold uppercase text-white hover:text-white/80 transition-colors">
            {tFooter('newsletter')}
          </a>
          <a href="https://www.dgterritorio.gov.pt/portal-ifama" className="text-xs font-bold uppercase text-white hover:text-white/80 transition-colors">
            {tFooter('portalIfama')}
          </a>
        </nav>

        {/* Funding Logos */}
        <FooterLogos />

        {/* DGT Address Information */}
        <div className="mb-6 mt-6">
          <h2 className="font-sans text-sm font-bold text-white mb-2">Direção-Geral do Território</h2>
          <p className="text-sm text-white">Rua Artilharia Um, 107, 1099-052 Lisboa</p>
          <p className="text-sm text-white">
            <a
              href="https://www.dgterritorio.gov.pt/contactos"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-white/80 transition-colors inline-flex items-center gap-1"
            >
              {tFooter('contacts')}
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </a>
          </p>
        </div>

        <div className="mt-6 pt-6 border-t border-white/20 text-center">
          <p className="text-sm text-white">
            {tFooter('copyright')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

