import { useSvgId } from './svgId.ts'

interface HelmetProps {
  className?: string
  // Shell colour; the stripe and grille stay gold and steel.
  colour?: string
}

// Side view of a batting helmet facing right, used where a player photo would go.
export function Helmet({ className, colour = '#1d3166' }: HelmetProps) {
  const shell = useSvgId('helmet-shell')
  const shine = useSvgId('helmet-shine')

  return (
    <svg viewBox="0 0 140 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={shell} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colour} />
          <stop offset="0.65" stopColor={colour} />
          <stop offset="1" stopColor={colour} stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={shine} cx="0.35" cy="0.25" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Neck guard and ear flap */}
      <path d="M24 66 L26 86 C28 96 48 100 62 95 L70 66 Z" fill={`url(#${shell})`} />
      <path d="M24 66 L26 86 C28 96 48 100 62 95 L70 66 Z" fill="#000000" opacity="0.35" />
      <circle cx="44" cy="80" r="2.6" fill="#050b1a" />
      <circle cx="52" cy="84" r="2.6" fill="#050b1a" />

      {/* Shell */}
      <path
        d="M16 70 C12 36 42 10 78 10 C108 10 126 30 124 58 L124 66 L16 70 Z"
        fill={`url(#${shell})`}
        stroke="#ffffff"
        strokeOpacity="0.15"
      />
      <path d="M16 70 C12 36 42 10 78 10 C108 10 126 30 124 58 L124 66 L16 70 Z" fill={`url(#${shine})`} />
      <path
        d="M26 34 C46 16 88 12 114 30"
        fill="none"
        stroke="#f5c242"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Peak */}
      <path d="M92 56 L134 60 C137 61 137 65 133 66 L92 68 Z" fill="#0a1530" />
      <path d="M92 56 L134 60" stroke="#f5c242" strokeOpacity="0.7" strokeWidth="1.5" />

      {/* Face grille */}
      {/* Chin strap from ear flap to grille */}
      <path d="M62 92 C76 100 90 102 98 98" fill="none" stroke="#0a1530" strokeWidth="3" />
      <g fill="none" stroke="#dbe3f0" strokeWidth="3.2" strokeLinecap="round">
        <path d="M98 68 C120 70 130 86 118 104" />
        <path d="M96 68 L96 98 C100 104 110 106 118 104" />
        <path d="M96 82 L126 82" />
        <path d="M96 94 L122 94" />
        <path d="M107 69 L107 104" />
        <path d="M117 72 L117 103" />
      </g>
    </svg>
  )
}
