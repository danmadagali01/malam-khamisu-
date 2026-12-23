import React, { useState } from 'react';

interface SurahStarBadgeProps {
  number: number;
  active?: boolean;
  size?: 'sm' | 'md';
}

export const SurahStarBadge: React.FC<SurahStarBadgeProps> = ({
  number,
  active = false,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'h-9 w-9 text-[11px]' : 'h-11 w-11 text-xs';
  return (
    <div
      className={`relative inline-flex ${dim} shrink-0 items-center justify-center tabular-nums font-medium`}
    >
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-colors duration-200 ${
          active ? 'text-[#E8C96B]' : 'text-[#D4AF37]/45 group-hover:text-[#D4AF37]/80'
        }`}
        fill={active ? 'rgba(212, 175, 55, 0.14)' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="11" y="11" width="26" height="26" rx="1" />
        <rect x="11" y="11" width="26" height="26" rx="1" transform="rotate(45 24 24)" />
      </svg>
      <span className={`relative z-10 ${active ? 'text-[#F5F1E6]' : 'text-[#E2D9C4]'}`}>
        {number}
      </span>
    </div>
  );
};

interface ResilientArtworkProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  children?: React.ReactNode;
}

export const ResilientArtwork: React.FC<ResilientArtworkProps> = ({
  src,
  alt,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  children,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#0D291E] via-[#071912] to-[#030D09] ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={imgClassName}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            className="h-1/2 w-1/2 text-[#D4AF37]/50"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="24" y="24" width="48" height="48" />
            <rect x="24" y="24" width="48" height="48" transform="rotate(45 48 48)" />
            <circle cx="48" cy="48" r="14" />
          </svg>
        </div>
      )}
      {children}
    </div>
  );
};

export const OrnamentDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-[#D4AF37]/40" />
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#D4AF37]/70" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="6" y="6" width="12" height="12" />
      <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
    </svg>
    <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D4AF37]/25 to-[#D4AF37]/40" />
  </div>
);
