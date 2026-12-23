import { useSvgId } from './svgId.ts'

interface JerseyProps {
  colour: string
  // Printed across the shoulders, like a name on a playing shirt.
  name?: string
  // Printed where the shirt number goes: "C" for a captain, "?" while undrawn.
  mark: string
  className?: string
}

// Dark print on light shirts, white print on dark ones.
function printColour(hex: string): string {
  const value = hex.replace('#', '')
  const full = value.length === 3 ? [...value].map((c) => c + c).join('') : value
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.6 ? '#0a1530' : '#ffffff'
}

const SHIRT =
  'M62 18 L40 26 L6 56 L26 88 L46 76 L46 186 C46 191 50 195 55 195 L145 195 C150 195 154 191 154 186 L154 76 L174 88 L194 56 L160 26 L138 18 C130 28 116 34 100 34 C84 34 70 28 62 18 Z'

// A cricket shirt seen from the back.
export function Jersey({ colour, name, mark, className }: JerseyProps) {
  const shade = useSvgId('jersey-shade')
  const print = printColour(colour)

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={shade} x1="0" x2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0.35" />
          <stop offset="0.25" stopColor="#000000" stopOpacity="0" />
          <stop offset="0.75" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <path d={SHIRT} fill={colour} />
      <path d={SHIRT} fill={`url(#${shade})`} />
      {/* Collar and sleeve cuffs */}
      <path
        d="M62 18 C70 28 84 34 100 34 C116 34 130 28 138 18 C128 24 116 27 100 27 C84 27 72 24 62 18 Z"
        fill="#0a1530"
        opacity="0.8"
      />
      <path d="M6 56 L26 88 L32 84 L12 52 Z" fill="#0a1530" opacity="0.6" />
      <path d="M194 56 L174 88 L168 84 L188 52 Z" fill="#0a1530" opacity="0.6" />
      {/* Side seams */}
      <path d="M58 80 L58 190 M142 80 L142 190" stroke="#000000" strokeOpacity="0.15" strokeWidth="2" />

      {name && (
        <text
          x="100"
          y="70"
          textAnchor="middle"
          fill={print}
          fontFamily="Oswald Variable, sans-serif"
          fontWeight="700"
          fontSize="19"
          letterSpacing="2"
          {...(name.length > 11 ? { textLength: 96, lengthAdjust: 'spacingAndGlyphs' } : {})}
        >
          {name.toUpperCase()}
        </text>
      )}
      <text
        x="100"
        y="162"
        textAnchor="middle"
        fill={print}
        opacity={mark === '?' ? 0.45 : 1}
        fontFamily="Oswald Variable, sans-serif"
        fontWeight="700"
        fontSize="84"
      >
        {mark}
      </text>
    </svg>
  )
}
