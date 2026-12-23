import { Field, NumberField, Panel, inputClass } from '../../components/common/form.tsx'
import { SQUAD_SIZE_RANGE, TEAM_COUNT_RANGE } from '../../config/defaults.ts'
import { useSetupStore } from '../../stores/setupStore.ts'
import { minimumPlayers, purchaseRange } from '../../utils/setupReadiness.ts'

export function TournamentSettingsForm() {
  const settings = useSetupStore((state) => state.settings)
  const updateSettings = useSetupStore((state) => state.updateSettings)

  const players = useSetupStore((state) => state.players)

  const buys = purchaseRange(settings)
  const summary = [
    { label: 'Players entered', value: `${players.length} (at least ${minimumPlayers(settings)})` },
    { label: 'Captains from the lucky draw', value: settings.teamCount },
    { label: 'Each team buys at auction', value: `${buys.min} to ${buys.max} players` },
    {
      label: 'Auction can place',
      value: `${settings.teamCount * buys.min} to ${settings.teamCount * buys.max} players`,
    },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
      <Panel title="Tournament">
        <Field label="Tournament name" hint="Shown on the landing page and the crest.">
          <input
            value={settings.tournamentName}
            onChange={(event) => updateSettings({ tournamentName: event.target.value })}
            placeholder="Noovosoft Premier League 2027"
            className={inputClass}
          />
        </Field>

        <dl className="mt-6 divide-y divide-white/5 rounded-lg bg-night-950/50 px-4 text-sm">
          {summary.map((item) => (
            <div key={item.label} className="flex items-center justify-between py-2.5">
              <dt className="text-white/60">{item.label}</dt>
              <dd className="font-semibold text-white tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title="Auction format" description="All amounts are in points. Changes save as you type.">
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <NumberField
              label="Teams"
              hint="One iconic player each."
              value={settings.teamCount}
              min={TEAM_COUNT_RANGE.min}
              max={TEAM_COUNT_RANGE.max}
              onChange={(teamCount) => updateSettings({ teamCount })}
            />
          </div>
          <div className="sm:col-span-2">
            <NumberField
              label="Minimum squad"
              hint="Per team, captain included."
              value={settings.minSquadSize}
              min={SQUAD_SIZE_RANGE.min}
              max={settings.maxSquadSize}
              onChange={(minSquadSize) => updateSettings({ minSquadSize })}
            />
          </div>
          <div className="sm:col-span-2">
            <NumberField
              label="Maximum squad"
              hint="A full team stops bidding."
              value={settings.maxSquadSize}
              min={settings.minSquadSize}
              max={SQUAD_SIZE_RANGE.max}
              onChange={(maxSquadSize) => updateSettings({ maxSquadSize })}
            />
          </div>
          <div className="sm:col-span-2">
            <NumberField
              label="Purse per team"
              hint="Points to spend."
              value={settings.budgetPerTeam}
              min={1}
              onChange={(budgetPerTeam) => updateSettings({ budgetPerTeam })}
            />
          </div>
          <div className="sm:col-span-2">
            <NumberField
              label="Default base price"
              hint="If a player has none."
              value={settings.defaultBasePrice}
              min={1}
              onChange={(defaultBasePrice) => updateSettings({ defaultBasePrice })}
            />
          </div>
          <div className="sm:col-span-2">
            <NumberField
              label="Bid step"
              hint="Minimum raise."
              value={settings.bidIncrement}
              min={1}
              onChange={(bidIncrement) => updateSettings({ bidIncrement })}
            />
          </div>
        </div>
      </Panel>
    </div>
  )
}
