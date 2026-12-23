import { useState } from 'react'
import { Panel, inputClass, secondaryButtonClass } from '../../components/common/form.tsx'
import { PLAYER_ROLES } from '../../config/defaults.ts'
import { setForRole, useSetupStore } from '../../stores/setupStore.ts'
import type { PlayerRole } from '../../types/tournament.ts'
import { minimumPlayers, resolveBasePrice } from '../../utils/setupReadiness.ts'
import { PlayerForm } from './PlayerForm.tsx'
import { createSamplePlayers } from './samplePlayers.ts'

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9L12 3Z"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlayersManager() {
  const players = useSetupStore((state) => state.players)
  const sets = useSetupStore((state) => state.sets)
  const settings = useSetupStore((state) => state.settings)
  const addPlayer = useSetupStore((state) => state.addPlayer)
  const updatePlayer = useSetupStore((state) => state.updatePlayer)
  const removePlayer = useSetupStore((state) => state.removePlayer)
  const replacePlayers = useSetupStore((state) => state.replacePlayers)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'All'>('All')
  const [setFilter, setSetFilter] = useState<string>('all')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const editing = players.find((player) => player.id === editingId) ?? null
  const needed = minimumPlayers(settings)
  // Rehearsal data: a mid-size squad for every team.
  const sampleCount =
    settings.teamCount * Math.round((settings.minSquadSize + settings.maxSquadSize) / 2)
  const iconicCount = players.filter((player) => player.isIconic).length
  const iconicFull = iconicCount >= settings.teamCount

  const setIndex = new Map(sets.map((item, index) => [item.id, index]))
  const setNames = new Map(sets.map((item) => [item.id, item.name.trim() || 'Unnamed set']))
  // Listed in auction order: iconic players first, then set by set, then players without a set.
  const orderOf = (player: (typeof players)[number]) =>
    player.isIconic ? -1 : (setIndex.get(player.setId ?? '') ?? sets.length)

  const query = search.trim().toLowerCase()
  const visible = players
    .filter(
      (player) =>
        (!query ||
          player.name.toLowerCase().includes(query) ||
          player.employeeId.toLowerCase().includes(query)) &&
        (roleFilter === 'All' || player.role === roleFilter) &&
        (setFilter === 'all' ||
          (setFilter === 'iconic' && player.isIconic) ||
          (setFilter === 'none' && !player.isIconic && !setIndex.has(player.setId ?? '')) ||
          (!player.isIconic && player.setId === setFilter)),
    )
    .sort((a, b) => orderOf(a) - orderOf(b))

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-40">
        <Panel
          title={editing ? 'Edit player' : 'Add player'}
          description={editing ? editing.name : 'Press Enter to add and start the next one.'}
        >
          <PlayerForm
            key={editing?.id ?? 'new'}
            player={editing}
            players={players}
            sets={sets}
            iconicLimit={settings.teamCount}
            defaultBasePrice={settings.defaultBasePrice}
            onSubmit={(input) => {
              if (editing) {
                updatePlayer(editing.id, input)
                setEditingId(null)
              } else {
                addPlayer(input)
              }
            }}
            onCancel={() => setEditingId(null)}
          />
        </Panel>
      </div>

      <section className="rounded-xl border border-white/10 bg-night-900/60">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/10 px-6 py-4">
          <p className="text-sm text-white/70">
            <strong className="text-base font-semibold text-white">{players.length}</strong> players
            (at least {needed})
          </p>
          <p className="text-sm text-white/70">
            <strong className="text-base font-semibold text-gold-300">{iconicCount}</strong> of{' '}
            {settings.teamCount} iconic
          </p>
          <div className="ml-auto flex gap-2">
            {players.length === 0 ? (
              <button
                type="button"
                onClick={() =>
                  replacePlayers(createSamplePlayers(sampleCount, settings.teamCount, sets))
                }
                className={secondaryButtonClass}
              >
                Load {sampleCount} test players
              </button>
            ) : confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    replacePlayers([])
                    setEditingId(null)
                    setConfirmClear(false)
                  }}
                  className="rounded-lg bg-red-500/90 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500"
                >
                  Delete all {players.length}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className={secondaryButtonClass}
                >
                  Keep
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className={secondaryButtonClass}
              >
                Clear list
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 px-6 py-4">
          <div className="w-full max-w-xs">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or employee ID"
              aria-label="Search players"
              className={inputClass}
            />
          </div>
          <div className="w-44">
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as PlayerRole | 'All')}
              className={inputClass}
              aria-label="Filter by role"
            >
              <option value="All">All roles</option>
              {PLAYER_ROLES.map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
          </div>
          <div className="w-44">
            <select
              value={setFilter}
              onChange={(event) => setSetFilter(event.target.value)}
              className={inputClass}
              aria-label="Filter by set"
            >
              <option value="all">All sets</option>
              <option value="iconic">Iconic players</option>
              {sets.map((item) => (
                <option key={item.id} value={item.id}>
                  {setNames.get(item.id)}
                </option>
              ))}
              <option value="none">Not in a set</option>
            </select>
          </div>
        </div>

        {players.length === 0 ? (
          <p className="px-6 pb-10 pt-4 text-center text-white/50">
            No players yet. Add them with the form, or load test players to rehearse.
          </p>
        ) : visible.length === 0 ? (
          <p className="px-6 pb-10 pt-4 text-center text-white/50">No players match the filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-xs tracking-wider text-white/50 uppercase">
                <tr className="border-y border-white/10">
                  <th className="px-4 py-3 font-medium">Player</th>
                  <th className="px-3 py-3 font-medium">Set</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 text-right font-medium">Base</th>
                  <th className="px-3 py-3 text-center font-medium">Iconic</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {visible.map((player) => {
                  const canToggleIconic = player.isIconic || !iconicFull
                  return (
                    <tr
                      key={player.id}
                      className={`border-b border-white/5 ${
                        player.id === editingId ? 'bg-gold-400/10' : 'hover:bg-white/5'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="block font-medium text-white">{player.name}</span>
                        {player.employeeId && (
                          <span className="block text-xs text-white/50">{player.employeeId}</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {player.isIconic ? (
                          <span className="text-gold-300">Captain draw</span>
                        ) : setNames.has(player.setId ?? '') ? (
                          <span className="text-white/80">{setNames.get(player.setId ?? '')}</span>
                        ) : (
                          <span className="text-amber-300">No set</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className="block text-white/80">{player.role}</span>
                        <span className="block text-xs text-white/50">
                          {player.battingStyle} bat · {player.bowlingStyle}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {player.isIconic ? null : (
                          (() => {
                            const { price, source } = resolveBasePrice(player, settings, sets)
                            return source === 'player' ? (
                              <span className="font-semibold text-white">{price}</span>
                            ) : (
                              <span className="text-white/60">
                                {price} <span className="text-xs text-white/40">{source}</span>
                              </span>
                            )
                          })()
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          disabled={!canToggleIconic}
                          onClick={() =>
                            updatePlayer(
                              player.id,
                              player.isIconic
                                ? {
                                    isIconic: false,
                                    setId: setForRole(sets, player.role)?.id ?? sets[0]?.id ?? null,
                                  }
                                : { isIconic: true, setId: null, basePrice: null },
                            )
                          }
                          aria-label={
                            player.isIconic
                              ? `Remove ${player.name} from iconic players`
                              : `Make ${player.name} an iconic player`
                          }
                          title={
                            canToggleIconic
                              ? undefined
                              : `All ${settings.teamCount} iconic slots are taken`
                          }
                          className={`rounded-md p-1 transition ${
                            player.isIconic
                              ? 'text-gold-400 hover:text-gold-300'
                              : 'text-white/30 hover:text-white/70 disabled:cursor-not-allowed disabled:hover:text-white/30'
                          }`}
                        >
                          <StarIcon filled={player.isIconic} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === player.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                removePlayer(player.id)
                                if (editingId === player.id) setEditingId(null)
                                setConfirmDeleteId(null)
                              }}
                              className="font-semibold text-red-300 hover:text-red-200"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="ml-3 text-white/60 hover:text-white"
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingId(player.id)}
                              className="text-gold-300 hover:text-gold-400"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(player.id)}
                              className="ml-3 text-white/50 hover:text-red-300"
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
