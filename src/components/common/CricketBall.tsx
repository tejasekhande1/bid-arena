interface CricketBallProps {
  className?: string
}

export function CricketBall({ className }: CricketBallProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#b3122b" />
      <circle cx="24" cy="22" r="14" fill="#ffffff" opacity="0.12" />
      <path d="M22 4 Q36 32 22 60" fill="none" stroke="#f6e7c8" strokeWidth="2" />
      <path d="M28 3 Q42 32 28 61" fill="none" stroke="#f6e7c8" strokeWidth="2" />
      <path
        d="M17 6 Q31 32 17 58"
        fill="none"
        stroke="#f6e7c8"
        strokeWidth="1.5"
        strokeDasharray="2 3"
      />
      <path
        d="M33 3 Q47 32 33 61"
        fill="none"
        stroke="#f6e7c8"
        strokeWidth="1.5"
        strokeDasharray="2 3"
      />
    </svg>
  )
}
