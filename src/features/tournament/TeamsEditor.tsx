import { Panel, inputClass } from '../../components/common/form.tsx'
import { TEAM_COLOURS, TEAM_NAMES } from '../../config/defaults.ts'
import { useSetupStore } from '../../stores/setupStore.ts'

function countBy(values: string[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

export function TeamsEditor() {
  const teams = useSetupStore((state) => state.teams)
  const updateTeam = useSetupStore((state) => state.updateTeam)

  const nameCounts = countBy(teams.map((team) => team.name.trim().toLowerCase()))
  const colourCounts = countBy(teams.map((team) => team.colour.toLowerCase()))

  return (
    <Panel
      title="Teams"
      description="Name each team and pick a colour that reads well on the projector. Captains are assigned in the lucky draw; the number of teams is set on the Tournament tab."
    >
      <ul className="divide-y divide-white/5">
        {teams.map((team, index) => {
          const name = team.name.trim()
          const nameError = !name
            ? 'Enter a team name.'
            : (nameCounts.get(name.toLowerCase()) ?? 0) > 1
              ? 'Another team already has this name.'
              : undefined
          const colourWarning =
            (colourCounts.get(team.colour.toLowerCase()) ?? 0) > 1
              ? 'Another team uses this colour.'
              : undefined
          const customColour = !TEAM_COLOURS.some(
            (colour) => colour.toLowerCase() === team.colour.toLowerCase(),
          )

          return (
            <li key={team.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <span className="w-4 text-right text-sm text-white/40 tabular-nums">
                  {index + 1}
                </span>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-night-950"
                  style={{ backgroundColor: team.colour }}
                  aria-hidden="true"
                >
                  {initialsOf(team.name) || index + 1}
                </span>
                <input
                  value={team.name}
                  onChange={(event) => updateTeam(team.id, { name: event.target.value })}
                  placeholder={TEAM_NAMES[index] ?? `Team ${index + 1}`}
                  aria-label={`Team ${index + 1} name`}
                  aria-invalid={nameError !== undefined}
                  className={`${inputClass} min-w-48 flex-1 ${nameError ? 'border-red-400/70!' : ''}`}
                />

                <div
                  className="flex items-center gap-1.5"
                  role="group"
                  aria-label={`Team ${index + 1} colour`}
                >
                  {TEAM_COLOURS.map((colour) => {
                    const selected = colour.toLowerCase() === team.colour.toLowerCase()
                    return (
                      <button
                        key={colour}
                        type="button"
                        aria-label={`Colour ${colour}`}
                        aria-pressed={selected}
                        onClick={() => updateTeam(team.id, { colour })}
                        className={`h-6 w-6 rounded-full ring-offset-2 ring-offset-night-900 transition ${
                          selected ? 'ring-2 ring-white' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: colour }}
                      />
                    )
                  })}
                  <label
                    className={`relative ml-1 h-6 w-6 cursor-pointer rounded-full ring-offset-2 ring-offset-night-900 transition hover:scale-110 ${
                      customColour ? 'ring-2 ring-white' : ''
                    }`}
                    style={{
                      background: customColour
                        ? team.colour
                        : 'conic-gradient(#e2554f, #f5a623, #3fbf72, #2ec4c6, #4f8fe2, #b06ad9, #e2554f)',
                    }}
                    title="Custom colour"
                  >
                    <input
                      type="color"
                      value={team.colour}
                      onChange={(event) => updateTeam(team.id, { colour: event.target.value })}
                      aria-label={`Team ${index + 1} custom colour`}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>
                </div>

                {/* Fixed-width slot on wide screens keeps every row's name field the same width. */}
                <p
                  className={`text-xs lg:block lg:w-52 lg:shrink-0 ${
                    nameError || colourWarning ? 'w-full' : 'hidden'
                  }`}
                >
                  {nameError && <span className="block text-red-300">{nameError}</span>}
                  {colourWarning && <span className="block text-amber-300">{colourWarning}</span>}
                </p>
              </div>

            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
