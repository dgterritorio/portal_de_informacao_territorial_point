import React, { createContext, useContext, useState } from 'react';

interface LogoContextValue {
  logoSrc: string | null;
  setLogoSrc: (src: string | null) => void;
}

const LogoContext = createContext<LogoContextValue>({
  logoSrc: null,
  setLogoSrc: () => {},
});

export const LogoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logoSrc, setLogoSrc] = useState<string | null>(null);
  return (
    <LogoContext.Provider value={{ logoSrc, setLogoSrc }}>
      {children}
    </LogoContext.Provider>
  );
};

export const useLogo = () => useContext(LogoContext);
