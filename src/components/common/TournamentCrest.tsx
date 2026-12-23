interface TournamentCrestProps {
  initials: string
  year: string | null
  className?: string
}

const SHIELD = 'M100 8 L184 34 V118 C184 172 148 210 100 232 C52 210 16 172 16 118 V34 Z'

// One bat drawn pointing up from the origin; the crest crosses two of them.
function Bat({ angle }: { angle: number }) {
  return (
    <g transform={`translate(100 136) rotate(${angle}) scale(0.8)`}>
      <rect x="-3.5" y="-100" width="7" height="44" rx="3" fill="#b3122b" />
      {[-92, -82, -72, -62].map((y) => (
        <line key={y} x1="-3.5" y1={y} x2="3.5" y2={y + 4} stroke="#7a0c1d" strokeWidth="1.5" />
      ))}
      <path
        d="M-5 -58 L5 -58 L14 -46 L14 86 Q14 96 0 96 Q-14 96 -14 86 L-14 -46 Z"
        fill="url(#crest-willow)"
        stroke="#8a6a3a"
        strokeWidth="1.5"
      />
      <line x1="0" y1="-40" x2="0" y2="84" stroke="#c9a46a" strokeWidth="2" />
    </g>
  )
}

export function TournamentCrest({ initials, year, className }: TournamentCrestProps) {
  return (
    <svg viewBox="0 0 200 240" className={className} role="img" aria-label={`${initials} ${year ?? ''} crest`}>
      <defs>
        <linearGradient id="crest-shield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d3166" />
          <stop offset="1" stopColor="#0a1530" />
        </linearGradient>
        <linearGradient id="crest-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf8a" />
          <stop offset="1" stopColor="#e0a91e" />
        </linearGradient>
        <linearGradient id="crest-willow" x1="0" x2="1">
          <stop offset="0" stopColor="#e8cf98" />
          <stop offset="0.5" stopColor="#f7e6bf" />
          <stop offset="1" stopColor="#d9b97c" />
        </linearGradient>
      </defs>

      <path d={SHIELD} fill="url(#crest-shield)" stroke="url(#crest-gold)" strokeWidth="7" />
      <path d={SHIELD} fill="none" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="1.5" transform="translate(100 120) scale(0.9) translate(-100 -120)" />

      <text
        x="100"
        y="60"
        textAnchor="middle"
        fill="url(#crest-gold)"
        fontFamily="Oswald Variable, sans-serif"
        fontWeight="700"
        fontSize="34"
        letterSpacing="3"
      >
        {initials}
      </text>

      <Bat angle={-32} />
      <Bat angle={32} />

      <circle cx="100" cy="150" r="19" fill="#b3122b" stroke="#7a0c1d" strokeWidth="1.5" />
      <path d="M93 132 Q106 150 93 168" fill="none" stroke="#f6e7c8" strokeWidth="1.8" />
      <path d="M99 131 Q112 150 99 169" fill="none" stroke="#f6e7c8" strokeWidth="1.8" />

      {year && (
        <g>
          <path d="M4 186 L24 186 L24 214 L4 214 L12 200 Z" fill="#b8860f" />
          <path d="M196 186 L176 186 L176 214 L196 214 L188 200 Z" fill="#b8860f" />
          <rect x="18" y="180" width="164" height="30" rx="3" fill="url(#crest-gold)" />
          <text
            x="100"
            y="203"
            textAnchor="middle"
            fill="#0a1530"
            fontFamily="Oswald Variable, sans-serif"
            fontWeight="700"
            fontSize="22"
            letterSpacing="4"
          >
            {year}
          </text>
        </g>
      )}
    </svg>
  )
}
