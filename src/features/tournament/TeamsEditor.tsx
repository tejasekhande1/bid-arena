import { Field, inputClass } from '../../components/common/form.tsx'
import { TEAM_COLOURS } from '../../config/defaults.ts'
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
  const budget = useSetupStore((state) => state.settings.budgetPerTeam)
  const updateTeam = useSetupStore((state) => state.updateTeam)

  const nameCounts = countBy(teams.map((team) => team.name.trim().toLowerCase()))
  const colourCounts = countBy(teams.map((team) => team.colour.toLowerCase()))

  return (
    <div className="space-y-4">
      <p className="text-sm text-white/60">
        Change the number of teams on the Tournament tab. Captains are assigned in the lucky draw
        on auction day.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((team, index) => {
          const name = team.name.trim()
          const nameError = !name
            ? 'Enter a team name.'
            : (nameCounts.get(name.toLowerCase()) ?? 0) > 1
              ? 'Another team already has this name.'
              : undefined
          const sharesColour = (colourCounts.get(team.colour.toLowerCase()) ?? 0) > 1

          return (
            <div
              key={team.id}
              className="overflow-hidden rounded-xl border border-white/10 bg-night-900/60"
            >
              <div className="h-1" style={{ backgroundColor: team.colour }} />
              <div className="space-y-5 p-5">
                <div className="flex items-end gap-4">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-night-950"
                    style={{ backgroundColor: team.colour }}
                  >
                    {initialsOf(team.name) || index + 1}
                  </span>
                  <div className="flex-1">
                    <Field label={`Team ${index + 1} name`} error={nameError}>
                      <input
                        value={team.name}
                        onChange={(event) => updateTeam(team.id, { name: event.target.value })}
                        placeholder={`Team ${index + 1}`}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-sm text-white/70">Colour</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {TEAM_COLOURS.map((colour) => {
                      const selected = colour.toLowerCase() === team.colour.toLowerCase()
                      return (
                        <button
                          key={colour}
                          type="button"
                          aria-label={`Use colour ${colour}`}
                          aria-pressed={selected}
                          onClick={() => updateTeam(team.id, { colour })}
                          className={`h-7 w-7 rounded-full border-2 transition ${
                            selected ? 'scale-110 border-white' : 'border-transparent hover:scale-105'
                          }`}
                          style={{ backgroundColor: colour }}
                        />
                      )
                    })}
                    <label className="relative ml-1 inline-flex h-7 cursor-pointer items-center rounded-full border border-white/15 px-3 text-xs text-white/70 hover:bg-white/10">
                      Custom
                      <input
                        type="color"
                        value={team.colour}
                        onChange={(event) => updateTeam(team.id, { colour: event.target.value })}
                        className="absolute inset-0 cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                  {sharesColour && (
                    <p className="mt-2 text-xs text-amber-300">
                      Another team uses this colour, which makes them hard to tell apart on screen.
                    </p>
                  )}
                </div>

                <p className="text-sm text-white/50">
                  Purse {budget.toLocaleString('en-US')} points
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
