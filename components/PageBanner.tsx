import React from 'react'

interface PageBannerProps {
  eyebrow: string
  title: string
  subtitle?: string
  portal?: 'hma' | 'samu'
  rightSlot?: React.ReactNode
}

export default function PageBanner({
  eyebrow,
  title,
  subtitle,
  portal = 'hma',
  rightSlot,
}: PageBannerProps) {
  const isSamu = portal === 'samu'
  const prefix = isSamu ? 'SAMU' : 'HMA'

  const gradientStyle = isSamu
    ? { backgroundImage: 'linear-gradient(95deg, #b91c1c 0%, #dc2626 42%, #d97706 100%)' }
    : { backgroundImage: 'linear-gradient(95deg, #172f75 0%, #1d4ed8 42%, #2563eb 74%, #0284c7 100%)' }

  return (
    <header
      className="relative w-full min-h-[120px] md:min-h-[136px] flex items-center overflow-hidden print:hidden no-print shadow-[0_6px_24px_rgba(23,47,117,0.16)] border-b border-white/10"
      style={gradientStyle}
    >
      <div className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_88%_15%,rgba(255,255,255,0.48),transparent_46%)]" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-sky-300/15 blur-2xl" />
      <div className="relative w-full px-6 md:px-10 py-5 md:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-100/90">
            {prefix} • {eyebrow}
          </p>
          <h1 className="mt-1 text-2xl md:text-[28px] font-black text-white tracking-tight leading-tight drop-shadow-sm">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-blue-100/90 font-medium leading-snug">
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot && (
          <div className="shrink-0 flex items-center gap-3">
            {rightSlot}
          </div>
        )}
      </div>
    </header>
  )
}
