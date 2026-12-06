import React from 'react';

export function KestrelLogo({ size = 'md', showWordmark = true, subtitle = '' }) {
  const boxSize = size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-[10px]';
  const textSize = size === 'lg' ? 'text-[19px]' : 'text-[16px]';

  return (
    <div className="group inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex ${boxSize} shrink-0 items-center justify-center overflow-hidden bg-black ring-1 ring-white/15 shadow-[0_1px_3px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform duration-300 ease-out group-hover:-translate-y-px`}
      >
        <img
          src="/kestrel-logo.jpg"
          alt="Kestrel"
          className="h-full w-full object-cover scale-125 transition-transform duration-300 ease-out group-hover:scale-[1.32]"
        />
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
