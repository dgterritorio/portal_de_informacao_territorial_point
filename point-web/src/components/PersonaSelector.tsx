import React, { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Persona, SELECTABLE_PERSONAS } from '@/lib/catalogApi';

interface PersonaSelectorProps {
  selectedPersona: Persona | null;
  onPersonaChange: (persona: Persona | null) => void;
  className?: string;
  variant?: 'default' | 'inline';
}

// Icons for each persona
const personaIcons: Record<Exclude<Persona, 'ALL'>, React.ReactNode> = {
  PUBLIC: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
  GOVERNMENT: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  RESEARCHER: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
  ),
  BUSINESS: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  EDUCATION: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d="M12 14l9-5-9-5-9 5 9 5z" />
      <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
    </svg>
  ),
};

export const PersonaSelector: React.FC<PersonaSelectorProps> = ({
  selectedPersona,
  onPersonaChange,
  className = '',
  variant = 'default',
}) => {
  const t = useTranslations('direction.personaSelector');
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePersonaSelect = (persona: Persona) => {
    onPersonaChange(persona === selectedPersona ? null : persona);
    setIsOpen(false);
  };

  const getPersonaLabel = (persona: Exclude<Persona, 'ALL'>) => {
    return t(`personas.${persona}` as any);
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 transition-all duration-200 ${
          variant === 'inline'
            ? `px-3 py-2 bg-transparent hover:bg-gray-50 ${
                selectedPersona
                  ? 'text-primary-700'
                  : 'text-gray-600'
              }`
            : `px-4 py-2.5 rounded-xl border-2 ${
                selectedPersona
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
              }`
        }`}
      >
        {selectedPersona && selectedPersona !== 'ALL' ? (
          <>
            <span className="text-primary-600">{personaIcons[selectedPersona]}</span>
            <span className="font-medium">{getPersonaLabel(selectedPersona)}</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="text-sm">{t('label')}</span>
          </>
        )}
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
            <p className="text-sm text-gray-600">{t('description')}</p>
          </div>

          {/* Persona Options */}
          <div className="py-2">
            {SELECTABLE_PERSONAS.map((persona) => (
              <button
                key={persona}
                type="button"
                onClick={() => handlePersonaSelect(persona)}
                className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors ${
                  selectedPersona === persona ? 'bg-primary-50' : ''
                }`}
              >
                <span className={`mt-0.5 ${selectedPersona === persona ? 'text-primary-600' : 'text-gray-700'}`}>
                  {personaIcons[persona]}
                </span>
                <div className="flex-1 text-left">
                  <p className={`font-medium ${selectedPersona === persona ? 'text-primary-700' : 'text-gray-900'}`}>
                    {getPersonaLabel(persona)}
                  </p>
                  <p className="text-xs text-gray-700 mt-0.5">
                    {t(`descriptions.${persona}` as any)}
                  </p>
                </div>
                {selectedPersona === persona && (
                  <svg className="w-5 h-5 text-primary-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>

          {/* Clear Selection */}
          {selectedPersona && (
            <div className="px-4 py-2 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  onPersonaChange(null);
                  setIsOpen(false);
                }}
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                ✕ {t('clearSelection')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

