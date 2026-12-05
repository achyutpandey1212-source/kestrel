import React from 'react';

export function KestrelLogo({ size = 'md', showWordmark = true, subtitle = '' }) {
  const boxSize = size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-[10px]';
  const svgSize = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  const textSize = size === 'lg' ? 'text-[19px]' : 'text-[16px]';

  return (
    <div className="group inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex ${boxSize} shrink-0 items-center justify-center bg-ink text-surface shadow-[0_1px_3px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.14)] transition-transform duration-300 ease-out group-hover:-translate-y-px`}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${svgSize} transition-transform duration-300 ease-out group-hover:scale-105`}
          aria-hidden="true"
        >
          {/* Swept left wing */}
          <path
            d="M6.5 12.5L21.2 18.8L16.4 24.2L6.5 12.5Z"
            fill="currentColor"
            fillOpacity="0.92"
          />
          {/* Diving kestrel body + notched falcon tail */}
          <path
            d="M21.2 18.8L34.5 8.5L26.2 22.6L32.2 32.5L20.4 25.8L12.2 33L16.4 24.2L21.2 18.8Z"
            fill="currentColor"
          />
          {/* Kestrel Rust leading-edge falcon strike facet */}
          <path
            d="M21.2 18.8L34.5 8.5L26.2 22.6L21.2 18.8Z"
            fill="#FB7A3C"
          />
          {/* Sharp raptor eye / beak notch */}
          <circle cx="26.4" cy="15.4" r="1.05" fill="#101010" />
        </svg>
      </span>

      {showWordmark && (
        <div className="flex flex-col">
          <span
            className={`${textSize} font-medium leading-none tracking-[-0.035em] text-ink`}
          >
            Kestrel
          </span>
          {subtitle && (
            <span className="mt-1 font-mono text-[10.5px] leading-none tracking-[0.04em] text-ink-faint">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
