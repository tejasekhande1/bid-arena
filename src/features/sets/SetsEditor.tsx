import { useState } from 'react'
import {
  OptionalNumberInput,
  Panel,
  inputClass,
  secondaryButtonClass,
} from '../../components/common/form.tsx'
import { useSetupStore } from '../../stores/setupStore.ts'

function ArrowIcon({ direction }: { direction: 'up' | 'down' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <path
        d={direction === 'up' ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const iconButtonClass =
  'rounded-md p-1 text-white/50 transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-20'

export function SetsEditor() {
  const sets = useSetupStore((state) => state.sets)
  const players = useSetupStore((state) => state.players)
  const defaultBasePrice = useSetupStore((state) => state.settings.defaultBasePrice)
  const addSet = useSetupStore((state) => state.addSet)
  const updateSet = useSetupStore((state) => state.updateSet)
  const removeSet = useSetupStore((state) => state.removeSet)
  const moveSet = useSetupStore((state) => state.moveSet)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)

  const nameCounts = new Map<string, number>()
  for (const item of sets) {
    const key = item.name.trim().toLowerCase()
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
  }

  return (
    <Panel
      title="Player sets"
      description="Players are auctioned set by set, top to bottom. A set's base price applies to its players unless a player has their own."
      action={
        <button
          type="button"
          onClick={() => addSet(`Set ${sets.length + 1}`)}
          className={`${secondaryButtonClass} shrink-0`}
        >
          Add set
        </button>
      }
    >
      {sets.length === 0 ? (
        <p className="py-6 text-center text-sm text-white/50">
          No sets yet. Add one to start grouping players.
        </p>
      ) : (
        <>
        <div
          className="flex items-center gap-x-4 pb-2 text-xs tracking-wider text-white/40 uppercase"
          aria-hidden="true"
        >
          <span className="w-4" />
          <span className="w-12">Order</span>
          <span className="min-w-48 flex-1">Set</span>
          <span className="w-32">Base price</span>
          <span className="w-20">Players</span>
          <span className="w-36" />
        </div>
        <ul className="divide-y divide-white/5 border-t border-white/5">
          {sets.map((item, index) => {
            const name = item.name.trim()
            const nameError = !name
              ? 'Enter a set name.'
              : (nameCounts.get(name.toLowerCase()) ?? 0) > 1
                ? 'Another set has this name.'
                : undefined
            const playerCount = players.filter(
              (player) => !player.isIconic && player.setId === item.id,
            ).length

            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-1.5 last:pb-0"
              >
                <span className="w-4 text-right text-sm text-white/40 tabular-nums">
                  {index + 1}
                </span>
                <div className="flex w-12">
                  <button
                    type="button"
                    onClick={() => moveSet(item.id, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${name || 'set'} up`}
                    className={iconButtonClass}
                  >
                    <ArrowIcon direction="up" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSet(item.id, 1)}
                    disabled={index === sets.length - 1}
                    aria-label={`Move ${name || 'set'} down`}
                    className={iconButtonClass}
                  >
                    <ArrowIcon direction="down" />
                  </button>
                </div>

                <input
                  value={item.name}
                  onChange={(event) => updateSet(item.id, { name: event.target.value })}
                  placeholder="Set name"
                  aria-label={`Set ${index + 1} name`}
                  aria-invalid={nameError !== undefined}
                  className={`${inputClass} min-w-48 flex-1 ${nameError ? 'border-red-400/70!' : ''}`}
                />

                <div className="w-32">
                  <OptionalNumberInput
                    value={item.basePrice}
                    onChange={(basePrice) => updateSet(item.id, { basePrice })}
                    placeholder={`${defaultBasePrice} default`}
                    label={`${name || 'Set'} base price`}
                  />
                </div>

                <span className="w-20 text-sm text-white/50 tabular-nums">
                  {playerCount} {playerCount === 1 ? 'player' : 'players'}
                </span>

                <span className="w-36 text-right text-sm">
                  {confirmRemoveId === item.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          removeSet(item.id)
                          setConfirmRemoveId(null)
                        }}
                        className="font-semibold text-red-300 hover:text-red-200"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveId(null)}
                        className="ml-3 text-white/60 hover:text-white"
                      >
                        Keep
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        playerCount > 0 ? setConfirmRemoveId(item.id) : removeSet(item.id)
                      }
                      className="text-white/50 hover:text-red-300"
                    >
                      Remove
                    </button>
                  )}
                </span>

                {(nameError || confirmRemoveId === item.id) && (
                  <p className="w-full pl-24 text-xs">
                    {nameError && <span className="text-red-300">{nameError} </span>}
                    {confirmRemoveId === item.id && (
                      <span className="text-amber-300">
                        Its {playerCount} {playerCount === 1 ? 'player' : 'players'} will need a
                        new set.
                      </span>
                    )}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
        </>
      )}
    </Panel>
  )
}
