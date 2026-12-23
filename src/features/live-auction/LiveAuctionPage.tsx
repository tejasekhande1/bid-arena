import { useCallback, useEffect, useRef, useState } from 'react'
import { TournamentCrest } from '../../components/common/TournamentCrest.tsx'
import { inputClass } from '../../components/common/form.tsx'
import { useAuctionStore, validCaptainPicks } from '../../stores/auctionStore.ts'
import { useSetupStore } from '../../stores/setupStore.ts'
import {
  allocateByDraw,
  bidProblem,
  describeHold,
  fairShareHold,
  buildRoundOrder,
  lowestBasePrice,
  maxBid,
  nextBidAmount,
  teamStandings,
} from '../../utils/auctionRules.ts'
import { resolveBasePrice } from '../../utils/setupReadiness.ts'
import { ActivityLog } from './ActivityLog.tsx'
import { AuctionPlayerCard } from './AuctionPlayerCard.tsx'
import { AuctionSummary } from './AuctionSummary.tsx'
import { LeaderPanel } from './LeaderPanel.tsx'
import { SoldOverlay } from './SoldOverlay.tsx'
import { TeamBidRow } from './TeamBidRow.tsx'

interface LiveAuctionPageProps {
  onBack: () => void
}

function splitYear(name: string): [string, string | null] {
  const match = name.match(/^(.*\S)\s+(\d{4})$/)
  return match ? [match[1], match[2]] : [name, null]
}

const actionButton =
  'rounded-xl border border-white/15 px-4 py-[1.2vh] font-display text-[min(1.5vw,2.2vh)] font-semibold tracking-wider text-white/80 uppercase transition enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30'

export function LiveAuctionPage({ onBack }: LiveAuctionPageProps) {
  const settings = useSetupStore((state) => state.settings)
  const teams = useSetupStore((state) => state.teams)
  const sets = useSetupStore((state) => state.sets)
  const players = useSetupStore((state) => state.players)
  const storedPicks = useAuctionStore((state) => state.captainPicks)
  const progress = useAuctionStore((state) => state.progress)
  const log = useAuctionStore((state) => state.log)
  const lastUndo = useAuctionStore((state) => state.undoStack.at(-1))
  const auction = useAuctionStore.getState

  const [customText, setCustomText] = useState('')
  const [sold, setSold] = useState<{ playerId: string; teamId: string; price: number } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const picks = validCaptainPicks(storedPicks, teams, players)
  const playerById = new Map(players.map((player) => [player.id, player]))
  const teamById = new Map(teams.map((team) => [team.id, team]))
  const setById = new Map(sets.map((item) => [item.id, item]))
  const auctionPool = players.filter((player) => !player.isIconic)

  const standings = teamStandings(teams, picks, progress.sales, players, settings)
  const current = playerById.get(progress.queue[0] ?? '')
  const currentSet = current ? setById.get(current.setId ?? '') : undefined
  const basePrice = current ? resolveBasePrice(current, settings, sets).price : 0
  const bids = progress.bids
  const highest = bids.at(-1)
  const leadingTeam = highest ? teamById.get(highest.teamId) : undefined
  // The cheapest player who could still be bought after this one sets the reserve (plan Q2).
  const reservePrice = lowestBasePrice(
    progress.started
      ? [...progress.queue.slice(1), ...progress.unsold]
      : auctionPool.map((player) => player.id),
    players,
    sets,
    settings,
  )

  const customAmount = customText.trim() === '' ? null : Number(customText)
  const bidAmount = customAmount ?? nextBidAmount(bids, basePrice, settings.bidIncrement)
  // Unsold players come back next round, so they still count as available.
  const playersLeftAfterThis = Math.max(0, progress.queue.length - 1) + progress.unsold.length
  const rows = standings.map((standing) => {
    const cap = maxBid(standing, reservePrice)
    const hold = fairShareHold(standing, standings, playersLeftAfterThis)
    return {
      standing,
      cap,
      problem: current
        ? bidProblem(standing, bidAmount, bids, basePrice, cap, hold !== null)
        : 'No player',
      holdNote: hold ? describeHold(hold, settings.minSquadSize) : null,
    }
  })

  const phase = !progress.started
    ? 'intro'
    : progress.queue.length > 0
      ? 'bidding'
      : progress.unsold.length > 0
        ? 'round-end'
        : 'complete'
  const noBuyers = standings.every((standing) => standing.full)
  const soldThisRound = progress.sales.filter((sale) => sale.round === progress.round).length

  function bid(index: number) {
    const row = rows[index]
    if (!row || row.problem !== null || phase !== 'bidding') return
    auction().placeBid(row.standing.team.id, bidAmount)
    setCustomText('')
  }

  function sell() {
    if (!current || !highest) return
    auction().sell()
    setSold({ playerId: current.id, teamId: highest.teamId, price: highest.amount })
  }

  // Stable, so the overlay's auto-close timer is not restarted on every render.
  const closeSold = useCallback(() => setSold(null), [])

  // Keyboard: 1 to 9 bid for that team, S sells, U unsold, N next (skip), Ctrl/Cmd+Z undo.
  const handlers = useRef({ bid, sell })
  useEffect(() => {
    handlers.current = { bid, sell }
  })
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        if (target.closest('input')) return
        event.preventDefault()
        auction().undo()
        return
      }
      if (target.closest('input, select, textarea') || event.metaKey || event.ctrlKey) return
      const key = event.key.toLowerCase()
      if (/^[1-9]$/.test(key)) handlers.current.bid(Number(key) - 1)
      else if (key === 's') handlers.current.sell()
      else if (key === 'u') auction().markUnsold()
      else if (key === 'n') auction().skip()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [auction])

  const [title, year] = splitYear(settings.tournamentName)
  const crestInitials = title
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
  const setIndex = currentSet ? sets.indexOf(currentSet) : -1
  const upNext = progress.queue.slice(1, 7)
  const soldPlayer = sold ? playerById.get(sold.playerId) : undefined
  const soldTeam = sold ? teamById.get(sold.teamId) : undefined

  return (
    <div className="night-sky relative flex h-screen flex-col overflow-hidden">
      {/* Header */}
      <header className="relative z-10 flex items-center gap-4 px-[2vw] pt-[2vh]">
        <TournamentCrest initials={crestInitials} year={year} className="h-[6.5vh] w-auto" />
        <div>
          <h1 className="font-display text-[min(3vw,4vh)] leading-none font-bold tracking-wide uppercase">
            Player <span className="text-gold-300">auction</span>
          </h1>
          <p className="mt-1 text-[1.4vh] tracking-[0.2em] text-white/55 uppercase">
            Round {progress.round}
            {currentSet &&
              ` · Set ${setIndex + 1} of ${sets.length}: ${currentSet.name}`} &middot;{' '}
            {progress.sales.length} of {auctionPool.length} sold
          </p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => auction().undo()}
            disabled={!lastUndo}
            title={lastUndo ? `Undo the ${lastUndo.label} (Ctrl+Z)` : 'Nothing to undo'}
            className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/75 transition enabled:hover:bg-white/10 disabled:opacity-30"
          >
            Undo{lastUndo ? ` ${lastUndo.label}` : ''}
          </button>
        </div>
      </header>

      {/* Stage and teams */}
      <main
        className={`relative z-10 grid min-h-0 flex-1 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-[1.5vw] px-[2vw] ${
          phase === 'complete' ? 'pt-[2vh] pb-[4vh]' : 'py-[2vh]'
        }`}
      >
        {phase === 'complete' ? (
          <section className="col-span-2 flex min-h-0 flex-col">
            <p className="mb-[1.5vh] font-display text-[4vh] leading-none font-bold uppercase">
              Auction <span className="text-gold-300">complete</span>
              <span className="ml-4 align-middle text-[1.6vh] font-normal tracking-[0.3em] text-white/50">
                Final squads
              </span>
            </p>
            <div className="min-h-0 flex-1">
              <AuctionSummary
                standings={standings}
                players={playerById}
                unsold={progress.unsold
                  .map((id) => playerById.get(id))
                  .filter((p) => p !== undefined)}
                settings={settings}
              />
            </div>
          </section>
        ) : (
          <>
            <section className="flex min-h-0 gap-[1.5vw] rounded-3xl border border-white/10 bg-night-900/40 p-[1.5vw]">
              {phase === 'bidding' && current ? (
                <>
                  <div className="h-full shrink-0">
                    <AuctionPlayerCard
                      player={current}
                      setName={currentSet?.name ?? 'No set'}
                      basePrice={basePrice}
                      colour={leadingTeam?.colour}
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <LeaderPanel
                      team={leadingTeam}
                      amount={highest?.amount ?? basePrice}
                      bidCount={bids.length}
                    />

                    {bids.length > 0 && (
                      <ol className="mt-[1vh] flex flex-wrap gap-1.5">
                        {bids
                          .slice(-6)
                          .reverse()
                          .map((item) => (
                            <li
                              key={item.at}
                              className="rounded-full px-2.5 py-0.5 text-[1.4vh] font-semibold text-night-950"
                              style={{ backgroundColor: teamById.get(item.teamId)?.colour }}
                            >
                              {item.amount}
                            </li>
                          ))}
                      </ol>
                    )}

                    <label className="mt-auto block text-[1.4vh] text-white/55">
                      <span className="tracking-[0.2em] uppercase">Custom bid</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={customText}
                        onChange={(event) => setCustomText(event.target.value)}
                        placeholder={String(nextBidAmount(bids, basePrice, settings.bidIncrement))}
                        className={`${inputClass} mt-1`}
                      />
                      <span className="mt-1 block text-white/35">
                        Optional. Type an amount, then press a team&rsquo;s bid button.
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={sell}
                      disabled={!highest}
                      className="mt-[1.5vh] rounded-2xl bg-gold-400 py-[1.6vh] font-display text-[min(2.2vw,3.2vh)] whitespace-nowrap font-bold tracking-wider text-night-950 uppercase shadow-[0_0_40px_rgb(245_194_66/0.4)] transition enabled:hover:bg-gold-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30 disabled:shadow-none"
                    >
                      {leadingTeam ? `Sold to ${leadingTeam.name}` : 'Sold'}
                    </button>
                    <div className="mt-[1vh] grid grid-cols-2 gap-[1vh]">
                      <button
                        type="button"
                        onClick={() => auction().markUnsold()}
                        disabled={bids.length > 0}
                        className={actionButton}
                      >
                        Unsold
                      </button>
                      <button
                        type="button"
                        onClick={() => auction().skip()}
                        disabled={bids.length > 0 || progress.queue.length < 2}
                        className={actionButton}
                      >
                        Skip for now
                      </button>
                    </div>
                    <p className="mt-[1vh] text-[1.3vh] text-white/35">
                      Keys: 1 to {teams.length} bid · S sold · U unsold · N skip · Ctrl+Z undo
                    </p>
                  </div>
                </>
              ) : phase === 'round-end' ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <p className="font-display text-[5vh] leading-none font-bold uppercase">
                    Round {progress.round} complete
                  </p>
                  <p className="mt-[1.5vh] max-w-[90%] text-[2vh] text-white/70">
                    {progress.unsold.length} {progress.unsold.length === 1 ? 'player' : 'players'}{' '}
                    still to be sold:{' '}
                    {progress.unsold.map((id) => playerById.get(id)?.name).join(', ')}
                  </p>
                  {soldThisRound === 0 && (
                    <p className="mt-[1.5vh] max-w-[90%] rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-[1.7vh] text-amber-100">
                      Nobody bid in round {progress.round}. Run another round, or allocate the
                      remaining players by draw: each goes at base price to a random team with
                      room, teams below the minimum squad first.
                    </p>
                  )}
                  <div className="mt-[3vh] flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        auction().startNextRound(buildRoundOrder(progress.unsold, players, sets))
                      }
                      className="rounded-full bg-gold-400 px-8 py-3 font-display text-[2.6vh] font-semibold tracking-wider text-night-950 uppercase transition hover:bg-gold-300"
                    >
                      Start round {progress.round + 1}
                    </button>
                    {soldThisRound === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          auction().allocateByDraw(
                            allocateByDraw(progress.unsold, standings, players, sets, settings),
                          )
                        }
                        className="rounded-full border-2 border-gold-400 px-6 py-3 font-display text-[2.2vh] font-semibold tracking-wider text-gold-300 uppercase transition hover:bg-gold-400/10"
                      >
                        Allocate by draw
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <p className="font-display text-[5vh] leading-none font-bold uppercase">
                    Ready for <span className="text-gold-300">round 1</span>
                  </p>
                  <p className="mt-[1.5vh] text-[2vh] text-white/70">
                    {auctionPool.length} players in {sets.length} sets. Players come up set by set,
                    in random order within each set.
                  </p>
                  <ol className="mt-[2vh] flex flex-wrap justify-center gap-2">
                    {sets.map((item, index) => (
                      <li
                        key={item.id}
                        className="rounded-full border border-white/15 px-3 py-1 text-[1.6vh] text-white/75"
                      >
                        {index + 1}. {item.name}{' '}
                        <span className="text-white/40">
                          ({auctionPool.filter((player) => player.setId === item.id).length})
                        </span>
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    onClick={() =>
                      auction().startAuction(
                        buildRoundOrder(
                          auctionPool.map((player) => player.id),
                          players,
                          sets,
                        ),
                      )
                    }
                    className="mt-[3vh] rounded-full bg-gold-400 px-10 py-3 font-display text-[2.8vh] font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_40px_rgb(245_194_66/0.45)] transition hover:bg-gold-300"
                  >
                    Bring out the first player
                  </button>
                </div>
              )}
            </section>

            <section className="flex min-h-0 flex-col gap-[1vh]">
              {noBuyers && phase === 'bidding' && (
                <p className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-[1.5vh] text-amber-200">
                  Every squad is full. Mark the remaining players unsold.
                </p>
              )}
              {rows.map(({ standing, cap, problem, holdNote }, index) => (
                <TeamBidRow
                  key={standing.team.id}
                  standing={standing}
                  index={index}
                  settings={settings}
                  cap={cap}
                  amount={phase === 'bidding' ? bidAmount : null}
                  problem={problem}
                  holdNote={phase === 'bidding' && problem === 'Held for others' ? holdNote : null}
                  leading={highest?.teamId === standing.team.id}
                  canBid={phase === 'bidding'}
                  onBid={() => bid(index)}
                />
              ))}
            </section>
          </>
        )}
      </main>

      {/* Up next and activity; hidden at the end so the final squads get the room */}
      {phase !== 'complete' && (
        <footer className="relative z-10 grid h-[17vh] shrink-0 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-[1.5vw] px-[2vw] pb-[2.5vh]">
          <div className="min-h-0 rounded-2xl border border-white/10 bg-night-900/50 px-4 py-[1vh]">
            <p className="text-[1.3vh] tracking-[0.25em] text-white/45 uppercase">
              Up next{bids.length === 0 && upNext.length > 0 && ' · tap to bring up now'}
            </p>
            <ol className="mt-[0.8vh] flex flex-wrap gap-2">
              {upNext.length === 0 && (
                <li className="text-[1.5vh] text-white/40">No one waiting.</li>
              )}
              {upNext.map((id) => {
                const player = playerById.get(id)
                if (!player) return null
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => auction().bringUp(id)}
                      disabled={bids.length > 0}
                      className="rounded-lg border border-white/10 bg-night-950/60 px-2.5 py-1 text-left text-[1.5vh] transition enabled:hover:border-gold-400/60 disabled:cursor-default"
                    >
                      <span className="block font-semibold">{player.name}</span>
                      <span className="block text-[1.2vh] text-white/45">
                        {setById.get(player.setId ?? '')?.name} · base{' '}
                        {resolveBasePrice(player, settings, sets).price}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
          <div className="min-h-0 overflow-hidden rounded-2xl border border-white/10 bg-night-900/50 px-4 py-[1vh]">
            <p className="text-[1.3vh] tracking-[0.25em] text-white/45 uppercase">Activity</p>
            <div className="mt-[0.8vh]">
              <ActivityLog log={log} players={playerById} teams={teamById} limit={5} />
            </div>
          </div>
        </footer>
      )}

      <div className="absolute bottom-[0.6vh] left-[2vw] z-10 flex items-center gap-4 text-[1.2vh] text-white/35">
        <button type="button" onClick={onBack} className="hover:text-white">
          Back to the draw
        </button>
        {progress.started &&
          (confirmReset ? (
            <span className="flex items-center gap-3">
              Clear all bids and sales? The captain draw stays.
              <button
                type="button"
                onClick={() => {
                  auction().resetAuction()
                  setConfirmReset(false)
                }}
                className="font-semibold text-red-300 hover:text-red-200"
              >
                Reset auction
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="hover:text-white"
              >
                Keep
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="hover:text-white"
            >
              Reset auction
            </button>
          ))}
      </div>

      {sold && soldPlayer && soldTeam && (
        <SoldOverlay player={soldPlayer} team={soldTeam} price={sold.price} onClose={closeSold} />
      )}
    </div>
  )
}
