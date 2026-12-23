import type { PlayerRole } from '../../types/tournament.ts'

interface RoleIconProps {
  role: PlayerRole
  className?: string
}

function Bat() {
  return (
    <g transform="rotate(40 12 12)">
      <rect x="10.8" y="0.5" width="2.4" height="7" rx="1" />
      <path d="M9 7.5 H15 V20 C15 22 13.6 23.5 12 23.5 C10.4 23.5 9 22 9 20 Z" />
    </g>
  )
}

function Ball({ cx = 12, cy = 12, r = 7 }: { cx?: number; cy?: number; r?: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <circle cx={cx} cy={cy} r={r - 0.9} strokeWidth="1.8" />
      <path
        d={`M${cx - r * 0.45} ${cy - r * 0.8} Q${cx + r * 0.2} ${cy} ${cx - r * 0.45} ${cy + r * 0.8}`}
        strokeWidth="1.4"
      />
      <path
        d={`M${cx - r * 0.05} ${cy - r * 0.9} Q${cx + r * 0.6} ${cy} ${cx - r * 0.05} ${cy + r * 0.9}`}
        strokeWidth="1.4"
      />
    </g>
  )
}

function Stumps() {
  return (
    <g>
      <rect x="4.5" y="3" width="15" height="1.8" rx="0.9" />
      <rect x="5.5" y="6" width="2.6" height="16" rx="1" />
      <rect x="10.7" y="6" width="2.6" height="16" rx="1" />
      <rect x="15.9" y="6" width="2.6" height="16" rx="1" />
    </g>
  )
}

// Bat for batters, ball for bowlers, stumps for keepers, bat and ball for all-rounders.
export function RoleIcon({ role, className }: RoleIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      {role === 'Batter' && <Bat />}
      {role === 'Bowler' && <Ball />}
      {role === 'Wicket-keeper' && <Stumps />}
      {role === 'All-rounder' && (
        <>
          <g transform="translate(-3 0)">
            <Bat />
          </g>
          <Ball cx={17.5} cy={17.5} r={5} />
        </>
      )}
    </svg>
  )
}
