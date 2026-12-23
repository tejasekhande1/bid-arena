// Top-down cricket ground. LandingPage tilts it in CSS for a broadcast-camera view.

interface StadiumGroundProps {
  className?: string
}

const CX = 500
const CY = 500
const FIELD = { rx: 398, ry: 378 }
const STANDS = { rx: 495, ry: 475 }

const CROWD_COLOURS = ['#f5c242', '#ffffff', '#3fbf72', '#e2554f', '#4f8fe2', '#b06ad9']

// Small seeded PRNG so the crowd is identical on every render.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CROWD = (() => {
  const random = mulberry32(2027)
  return Array.from({ length: 1400 }, () => {
    const angle = random() * Math.PI * 2
    const spread = 1.06 + random() * 0.16
    return {
      x: CX + Math.cos(angle) * FIELD.rx * spread,
      y: CY + Math.sin(angle) * FIELD.ry * spread,
      r: 2 + random() * 2,
      fill: CROWD_COLOURS[Math.floor(random() * CROWD_COLOURS.length)],
      opacity: 0.3 + random() * 0.55,
    }
  })
})()

const STRIPE_WIDTH = 36

export function StadiumGround({ className }: StadiumGroundProps) {
  return (
    <svg viewBox="0 0 1000 1000" className={className} aria-hidden="true">
      <defs>
        <clipPath id="stadium-field-clip">
          <ellipse cx={CX} cy={CY} rx={FIELD.rx} ry={FIELD.ry} />
        </clipPath>
        <radialGradient id="stadium-turf">
          <stop offset="0" stopColor="#35b065" />
          <stop offset="0.7" stopColor="#1f7d45" />
          <stop offset="1" stopColor="#145a31" />
        </radialGradient>
        <linearGradient id="stadium-pitch" x1="0" x2="1">
          <stop offset="0" stopColor="#b8915a" />
          <stop offset="0.5" stopColor="#dcbd84" />
          <stop offset="1" stopColor="#b8915a" />
        </linearGradient>
      </defs>

      {/* Stands and crowd */}
      <ellipse cx={CX} cy={CY} rx={STANDS.rx} ry={STANDS.ry} fill="#0b1532" />
      {[1.1, 1.16, 1.22].map((k) => (
        <ellipse
          key={k}
          cx={CX}
          cy={CY}
          rx={FIELD.rx * k}
          ry={FIELD.ry * k}
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.06"
          strokeWidth="2"
        />
      ))}
      {CROWD.map((dot, i) => (
        <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fill={dot.fill} opacity={dot.opacity} />
      ))}

      {/* Advertising boards around the boundary */}
      <ellipse
        cx={CX}
        cy={CY}
        rx={FIELD.rx + 9}
        ry={FIELD.ry + 9}
        fill="none"
        stroke="#12214a"
        strokeWidth="14"
      />
      <ellipse
        cx={CX}
        cy={CY}
        rx={FIELD.rx + 9}
        ry={FIELD.ry + 9}
        fill="none"
        stroke="#f5c242"
        strokeOpacity="0.55"
        strokeWidth="6"
        strokeDasharray="70 24"
      />

      {/* Outfield with mowing stripes */}
      <ellipse cx={CX} cy={CY} rx={FIELD.rx} ry={FIELD.ry} fill="url(#stadium-turf)" />
      <g clipPath="url(#stadium-field-clip)">
        {Array.from({ length: Math.ceil(1000 / (STRIPE_WIDTH * 2)) }, (_, i) => (
          <rect
            key={i}
            x={i * STRIPE_WIDTH * 2}
            y="0"
            width={STRIPE_WIDTH}
            height="1000"
            fill="#ffffff"
            opacity="0.05"
          />
        ))}
      </g>

      {/* Boundary rope and 30-yard circle */}
      <ellipse
        cx={CX}
        cy={CY}
        rx={FIELD.rx - 16}
        ry={FIELD.ry - 16}
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.9"
        strokeWidth="3"
      />
      <ellipse
        cx={CX}
        cy={CY}
        rx="200"
        ry="190"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.5"
        strokeWidth="2"
        strokeDasharray="6 8"
      />

      {/* Pitch, creases and stumps */}
      <rect x="481" y="418" width="38" height="164" rx="2" fill="url(#stadium-pitch)" />
      <g stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.95">
        <line x1="476" y1="431" x2="524" y2="431" />
        <line x1="476" y1="569" x2="524" y2="569" />
        <line x1="468" y1="444" x2="532" y2="444" />
        <line x1="468" y1="556" x2="532" y2="556" />
        <line x1="481" y1="424" x2="481" y2="444" />
        <line x1="519" y1="424" x2="519" y2="444" />
        <line x1="481" y1="556" x2="481" y2="576" />
        <line x1="519" y1="556" x2="519" y2="576" />
      </g>
      {[431, 569].map((y) =>
        [495, 500, 505].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#f6e7c8" />),
      )}
    </svg>
  )
}
