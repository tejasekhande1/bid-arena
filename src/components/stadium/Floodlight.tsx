interface FloodlightProps {
  className?: string
}

const LAMP_COLUMNS = 4
const LAMP_ROWS = 3

export function Floodlight({ className }: FloodlightProps) {
  return (
    <svg viewBox="0 0 120 400" className={className} aria-hidden="true">
      <polygon points="56,72 64,72 72,400 48,400" fill="#16224a" />
      <g stroke="#16224a" strokeWidth="2">
        {[120, 180, 240, 300, 360].map((y) => (
          <line key={y} x1="52" y1={y} x2="68" y2={y + 30} />
        ))}
      </g>
      <rect x="6" y="8" width="108" height="66" rx="5" fill="#16224a" />
      {Array.from({ length: LAMP_COLUMNS * LAMP_ROWS }, (_, i) => (
        <rect
          key={i}
          x={14 + (i % LAMP_COLUMNS) * 24.5}
          y={15 + Math.floor(i / LAMP_COLUMNS) * 18.5}
          width="19"
          height="13"
          rx="2"
          fill="#fff8e1"
          className="floodlight-lamp"
        />
      ))}
    </svg>
  )
}
