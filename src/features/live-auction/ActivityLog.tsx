import type { LogEntry } from '../../stores/auctionStore.ts'
import type { Player, Team } from '../../types/tournament.ts'

interface ActivityLogProps {
  log: LogEntry[]
  players: Map<string, Player>
  teams: Map<string, Team>
  limit: number
}

function time(at: string): string {
  return new Date(at).toLocaleTimeString('en-GB', { hour12: false })
}

// Timestamped record of every bid, sale and correction (plan R4.7). Newest first.
export function ActivityLog({ log, players, teams, limit }: ActivityLogProps) {
  const name = (id?: string) => (id ? (players.get(id)?.name ?? 'Unknown player') : '')
  const team = (id?: string) => (id ? teams.get(id) : undefined)

  function describe(item: LogEntry) {
    const t = team(item.teamId)
    const teamName = t ? (
      <span className="font-semibold" style={{ color: t.colour }}>
        {t.name}
      </span>
    ) : null
    switch (item.kind) {
      case 'start':
        return <>Round 1 started with {item.count} players</>
      case 'round':
        return (
          <>
            Round {item.round} started with {item.count} unsold{' '}
            {item.count === 1 ? 'player' : 'players'}
          </>
        )
      case 'bid':
        return (
          <>
            {teamName} bid <b className="text-white">{item.amount}</b> for {name(item.playerId)}
          </>
        )
      case 'sold':
        return (
          <>
            <b className="text-gold-300">Sold</b> {name(item.playerId)} to {teamName} for{' '}
            <b className="text-white">{item.amount}</b>
          </>
        )
      case 'unsold':
        return <>Unsold: {name(item.playerId)}</>
      case 'skip':
        return <>Skipped {name(item.playerId)}, moved to the end of the set</>
      case 'pick':
        // Kept for logs saved before bringing players forward was removed.
        return <>Brought up {name(item.playerId)}</>
      case 'allocated':
        return (
          <>
            <b className="text-gold-300">Drawn</b> {name(item.playerId)} to {teamName} at{' '}
            <b className="text-white">{item.amount}</b>
          </>
        )
      case 'undo':
        return <span className="text-amber-300">Undid the {item.note}</span>
    }
  }

  const recent = log.slice(-limit).reverse()

  return (
    <ol className="space-y-[0.5vh] text-[1.5vh] text-white/70">
      {recent.length === 0 && <li className="text-white/40">Nothing yet.</li>}
      {recent.map((item) => (
        <li key={item.id} className="flex gap-3 truncate">
          <span className="shrink-0 text-white/35 tabular-nums">{time(item.at)}</span>
          <span className="truncate">{describe(item)}</span>
        </li>
      ))}
    </ol>
  )
}
