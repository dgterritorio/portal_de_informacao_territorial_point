import React from 'react';

interface WaveBackgroundProps {
  opacity?: number;
  bgColor?: string;
}

export const WaveBackground: React.FC<WaveBackgroundProps> = ({
  opacity = 0.07,
  bgColor = '#f8fafc',
}) => (
  <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-[500px] pointer-events-none" style={{ zIndex: -1 }}>
    <svg
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 1440 600"
      preserveAspectRatio="xMidYMin slice"
      fill="none"
      style={{ opacity }}
    >
      {/* Primary waves — accent.blue, 130px vertical spacing */}
      <path d="M0,60  Q180,32  360,60  Q540,88  720,60  Q900,32  1080,60  Q1260,88  1440,60"  stroke="#0e68d8" strokeWidth="1.5"/>
      <path d="M0,190 Q180,162 360,190 Q540,218 720,190 Q900,162 1080,190 Q1260,218 1440,190" stroke="#0e68d8" strokeWidth="1.5"/>
      <path d="M0,320 Q180,292 360,320 Q540,348 720,320 Q900,292 1080,320 Q1260,348 1440,320" stroke="#0e68d8" strokeWidth="1.3"/>
      <path d="M0,450 Q180,422 360,450 Q540,478 720,450 Q900,422 1080,450 Q1260,478 1440,450" stroke="#0e68d8" strokeWidth="1.2"/>
      <path d="M0,580 Q180,552 360,580 Q540,608 720,580 Q900,552 1080,580 Q1260,608 1440,580" stroke="#0e68d8" strokeWidth="1.1"/>
      {/* Secondary waves — accent.pointBlue, interleaved between primaries */}
      <path d="M0,25  Q180,3   360,25  Q540,47  720,25  Q900,3   1080,25  Q1260,47  1440,25"  stroke="#6BA4D9" strokeWidth="1.0"/>
      <path d="M0,125 Q180,103 360,125 Q540,147 720,125 Q900,103 1080,125 Q1260,147 1440,125" stroke="#6BA4D9" strokeWidth="1.0"/>
      <path d="M0,255 Q180,233 360,255 Q540,277 720,255 Q900,233 1080,255 Q1260,277 1440,255" stroke="#6BA4D9" strokeWidth="0.9"/>
      <path d="M0,385 Q180,363 360,385 Q540,407 720,385 Q900,363 1080,385 Q1260,407 1440,385" stroke="#6BA4D9" strokeWidth="0.9"/>
      <path d="M0,515 Q180,493 360,515 Q540,537 720,515 Q900,493 1080,515 Q1260,537 1440,515" stroke="#6BA4D9" strokeWidth="0.8"/>
    </svg>
    <div
      className="absolute inset-0"
      style={{
        background: `linear-gradient(to bottom, transparent 0%, transparent 35%, ${bgColor} 80%)`,
      }}
    />
  </div>
);
