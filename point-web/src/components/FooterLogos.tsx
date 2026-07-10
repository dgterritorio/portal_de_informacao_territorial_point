import React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

/**
 * FooterLogos Component
 *
 * Displays official Portuguese government and EU funding logos in the footer.
 * Includes:
 * - NextGenerationEU (EU Flag + Text)
 * - PRR (Plano de Recuperação e Resiliência)
 * - República Portuguesa
 *
 * Note: PoInT logo has been moved to the header (AgoraHeader component)
 */
export const FooterLogos: React.FC = () => {
  const t = useTranslations('footer');

  return (
    <div className="mt-8 pt-8 border-t border-primary-100">
      <div className="text-center mb-4">
        <p className="text-xs text-primary-600 max-w-4xl mx-auto">
          {t('fundingDisclaimer')}
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1 gap-8 items-center justify-items-center">
        <div className="flex items-center justify-center  p-4 rounded-lg w-full">
          <Image
              src="/images/logos/Logos_footer.png"
              alt="PRR - Plano de Recuperação e Resiliência, República Portuguesa, União Europeia - NextGenerationEU"
              width={3254}
              height={161}
              className="h-16 w-auto object-contain"
          />
        </div>

      </div>

    </div>
  );
};

export default FooterLogos;

