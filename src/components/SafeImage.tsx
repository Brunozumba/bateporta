import React, { useState } from 'react';

interface SafeImageProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  title,
  subtitle,
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-[#F2F1EE] flex flex-col justify-between p-6 relative overflow-hidden select-none"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 240 160"
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern id="samakaka-geo" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M20 0 L40 20 L20 40 L0 20 Z" fill="none" stroke="#7C1D2E" strokeWidth="1.5" />
              <path d="M20 8 L32 20 L20 32 L8 20 Z" fill="none" stroke="#141413" strokeWidth="1" />
              <circle cx="20" cy="20" r="2.2" fill="#9A7B2C" />
            </pattern>
          </defs>
          <rect width="240" height="160" fill="url(#samakaka-geo)" />
        </svg>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#5C5B57] font-mono">
          <span>PatePortas</span>
          <span>Angola</span>
        </div>

        <div className="relative z-10 my-auto py-3">
          {subtitle && (
            <p className="text-xs text-[#7C1D2E] font-medium mb-1.5">{subtitle}</p>
          )}
          <p className="font-serif text-lg leading-snug text-[#141413] font-semibold line-clamp-3">
            {title}
          </p>
        </div>

        <div className="relative z-10 h-px w-12 bg-[#7C1D2E]/40" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
