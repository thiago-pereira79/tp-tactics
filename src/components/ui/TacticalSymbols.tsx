import React from 'react';

interface SymbolProps {
  className?: string;
  animate?: boolean;
  strokeWidth?: number;
}

export const SymbolX: React.FC<SymbolProps> = ({
  className = 'w-10 h-10',
  animate = false,
  strokeWidth = 9,
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`${className} ${animate ? 'tp-animate-symbol' : ''}`}
  >
    <line
      x1="16"
      y1="16"
      x2="48"
      y2="48"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      className={animate ? 'tp-animate-stroke' : ''}
    />
    <line
      x1="48"
      y1="16"
      x2="16"
      y2="48"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      style={animate ? { animationDelay: '70ms' } : undefined}
      className={animate ? 'tp-animate-stroke' : ''}
    />
  </svg>
);

export const SymbolO: React.FC<SymbolProps> = ({
  className = 'w-10 h-10',
  animate = false,
  strokeWidth = 9,
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`${className} ${animate ? 'tp-animate-symbol' : ''}`}
  >
    <circle
      cx="32"
      cy="32"
      r="17"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      className={animate ? 'tp-animate-stroke' : ''}
    />
  </svg>
);

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
    <rect
      x="2"
      y="2"
      width="32"
      height="32"
      rx="9"
      fill="#FFD65A"
      stroke="#50372E"
      strokeWidth="2.5"
    />
    <line
      x1="14"
      y1="7"
      x2="14"
      y2="29"
      stroke="#50372E"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.35"
    />
    <line
      x1="22"
      y1="7"
      x2="22"
      y2="29"
      stroke="#50372E"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.35"
    />
    <line
      x1="7"
      y1="14"
      x2="29"
      y2="14"
      stroke="#50372E"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.35"
    />
    <line
      x1="7"
      y1="22"
      x2="29"
      y2="22"
      stroke="#50372E"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.35"
    />
    <path
      d="M7.5 7.5L11.5 11.5M11.5 7.5L7.5 11.5"
      stroke="#F25430"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle cx="18" cy="18" r="2.7" stroke="#498A22" strokeWidth="2.6" />
    <path
      d="M24.5 24.5L28.5 28.5M28.5 24.5L24.5 28.5"
      stroke="#F25430"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);
