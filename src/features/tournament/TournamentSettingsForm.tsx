import { Field, NumberField, Panel, inputClass } from '../../components/common/form.tsx'
import { SQUAD_SIZE_RANGE, TEAM_COUNT_RANGE } from '../../config/defaults.ts'
import { useSetupStore } from '../../stores/setupStore.ts'
import { playersNeeded } from '../../utils/setupReadiness.ts'

export function TournamentSettingsForm() {
  const settings = useSetupStore((state) => state.settings)
  const updateSettings = useSetupStore((state) => state.updateSettings)

  const needed = playersNeeded(settings)
  const auctionPool = needed - settings.teamCount

  return (
    <div className="space-y-6">
      <Panel title="Tournament">
        <Field label="Tournament name" hint="Shown on the landing page and the crest.">
          <input
            value={settings.tournamentName}
            onChange={(event) => updateSettings({ tournamentName: event.target.value })}
            placeholder="Noovosoft Premier League 2027"
            className={inputClass}
          />
        </Field>
      </Panel>

      <Panel
        title="Auction format"
        description="All amounts are in points. Changes save as you type."
      >
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField
            label="Teams"
            hint="Also the number of iconic players (one captain per team)."
            value={settings.teamCount}
            min={TEAM_COUNT_RANGE.min}
            max={TEAM_COUNT_RANGE.max}
            onChange={(teamCount) => updateSettings({ teamCount })}
          />
          <NumberField
            label="Squad size"
            hint="Players per team, captain included."
            value={settings.squadSize}
            min={SQUAD_SIZE_RANGE.min}
            max={SQUAD_SIZE_RANGE.max}
            onChange={(squadSize) => updateSettings({ squadSize })}
          />
          <NumberField
            label="Purse per team"
            hint="Points each team can spend in the auction."
            value={settings.budgetPerTeam}
            min={1}
            onChange={(budgetPerTeam) => updateSettings({ budgetPerTeam })}
          />
          <NumberField
            label="Default base price"
            hint="Used for players without a base price of their own."
            value={settings.defaultBasePrice}
            min={1}
            onChange={(defaultBasePrice) => updateSettings({ defaultBasePrice })}
          />
          <NumberField
            label="Bid step"
            hint="Minimum raise over the current bid."
            value={settings.bidIncrement}
            min={1}
            onChange={(bidIncrement) => updateSettings({ bidIncrement })}
          />
        </div>

        <p className="mt-6 rounded-xl bg-night-950/60 px-4 py-3 text-sm text-white/70">
          This format needs <strong className="text-gold-300">{needed} players</strong>:{' '}
          {settings.teamCount} captains from the lucky draw and {auctionPool} for the auction. Each
          team buys {settings.squadSize - 1} players.
        </p>
      </Panel>
    </div>
  )
}
