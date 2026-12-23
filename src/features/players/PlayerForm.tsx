import { useRef, useState, type FormEvent } from 'react'
import {
  Field,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../../components/common/form.tsx'
import { BATTING_STYLES, BOWLING_STYLES, PLAYER_ROLES } from '../../config/defaults.ts'
import { setForRole } from '../../stores/setupStore.ts'
import type { Player, PlayerInput, PlayerSet } from '../../types/tournament.ts'

interface PlayerFormProps {
  player: Player | null
  players: Player[]
  sets: PlayerSet[]
  iconicLimit: number
  defaultBasePrice: number
  onSubmit: (input: PlayerInput) => void
  onCancel: () => void
}

type FormErrors = Partial<Record<'name' | 'employeeId' | 'setId' | 'basePrice', string>>

const EMPTY_PLAYER: PlayerInput = {
  name: '',
  employeeId: '',
  role: 'Batter',
  battingStyle: 'Right-hand',
  bowlingStyle: 'Does not bowl',
  basePrice: null,
  setId: null,
  isIconic: false,
}

function toInput(player: Player): PlayerInput {
  const { id: _id, ...input } = player
  return input
}

export function PlayerForm({
  player,
  players,
  sets,
  iconicLimit,
  defaultBasePrice,
  onSubmit,
  onCancel,
}: PlayerFormProps) {
  const [form, setForm] = useState<PlayerInput>(() =>
    player
      ? toInput(player)
      : { ...EMPTY_PLAYER, setId: setForRole(sets, EMPTY_PLAYER.role)?.id ?? sets[0]?.id ?? null },
  )
  const [basePriceText, setBasePriceText] = useState(player?.basePrice?.toString() ?? '')
  const [errors, setErrors] = useState<FormErrors>({})
  // Until someone picks a set by hand, the set follows the role.
  const [setChosen, setSetChosen] = useState(player !== null)

  const selectedSet = sets.find((item) => item.id === form.setId)
  const fallbackPrice =
    selectedSet?.basePrice !== null && selectedSet?.basePrice !== undefined
      ? { price: selectedSet.basePrice, from: `the ${selectedSet.name.trim()} set price` }
      : { price: defaultBasePrice, from: 'the default' }
  const nameRef = useRef<HTMLInputElement>(null)

  const others = players.filter((other) => other.id !== player?.id)
  const iconicFull = others.filter((other) => other.isIconic).length >= iconicLimit

  function update(patch: Partial<PlayerInput>) {
    setForm((current) => ({ ...current, ...patch }))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const name = form.name.trim()
    const employeeId = form.employeeId.trim()
    const nextErrors: FormErrors = {}

    if (!name) {
      nextErrors.name = 'Enter a name.'
    } else if (others.some((other) => other.name.trim().toLowerCase() === name.toLowerCase())) {
      nextErrors.name = `${name} is already on the list.`
    }

    if (
      employeeId &&
      others.some((other) => other.employeeId.trim().toLowerCase() === employeeId.toLowerCase())
    ) {
      nextErrors.employeeId = `Employee ID ${employeeId} is already in use.`
    }

    if (!form.isIconic && !selectedSet) {
      nextErrors.setId = 'Choose a set.'
    }

    let basePrice: number | null = null
    if (!form.isIconic && basePriceText.trim()) {
      const parsed = Number(basePriceText)
      if (!Number.isInteger(parsed) || parsed < 1) {
        nextErrors.basePrice = 'Enter a whole number of points, at least 1.'
      } else {
        basePrice = parsed
      }
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({ ...form, name, employeeId, basePrice, setId: form.isIconic ? null : form.setId })

    // Keep role and set for the next entry: players are often entered set by set.
    if (!player) {
      setForm((current) => ({
        ...EMPTY_PLAYER,
        role: current.role,
        setId: current.isIconic ? (setForRole(sets, current.role)?.id ?? null) : current.setId,
      }))
      setBasePriceText('')
      nameRef.current?.focus()
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label="Name" error={errors.name}>
        <input
          ref={nameRef}
          value={form.name}
          onChange={(event) => update({ name: event.target.value })}
          placeholder="Full name"
          className={inputClass}
          autoFocus={player !== null}
        />
      </Field>

      <Field label="Employee ID" hint="Optional." error={errors.employeeId}>
        <input
          value={form.employeeId}
          onChange={(event) => update({ employeeId: event.target.value })}
          placeholder="EMP123"
          className={inputClass}
        />
      </Field>

      <Field label="Role">
        <select
          value={form.role}
          onChange={(event) => {
            const role = event.target.value as PlayerInput['role']
            update(
              setChosen ? { role } : { role, setId: setForRole(sets, role)?.id ?? form.setId },
            )
          }}
          className={inputClass}
        >
          {PLAYER_ROLES.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>
      </Field>

      <Field
        label="Set"
        hint={form.isIconic ? 'Not needed: iconic players are not auctioned.' : undefined}
        error={errors.setId}
      >
        <select
          value={form.isIconic ? '' : (form.setId ?? '')}
          disabled={form.isIconic}
          onChange={(event) => {
            setSetChosen(true)
            update({ setId: event.target.value || null })
          }}
          className={inputClass}
        >
          {(form.isIconic || !selectedSet) && <option value="">Choose a set</option>}
          {sets.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name.trim() || 'Unnamed set'}
            </option>
          ))}
        </select>
      </Field>

      <div className="space-y-4">
        <Field label="Batting">
          <select
            value={form.battingStyle}
            onChange={(event) =>
              update({ battingStyle: event.target.value as PlayerInput['battingStyle'] })
            }
            className={inputClass}
          >
            {BATTING_STYLES.map((style) => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </Field>
        <Field label="Bowling">
          <select
            value={form.bowlingStyle}
            onChange={(event) =>
              update({ bowlingStyle: event.target.value as PlayerInput['bowlingStyle'] })
            }
            className={inputClass}
          >
            {BOWLING_STYLES.map((style) => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </Field>
      </div>

      <label
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 transition ${
          form.isIconic ? 'border-gold-400/60 bg-gold-400/10' : 'border-white/10 bg-night-950/40'
        } ${iconicFull && !form.isIconic ? 'opacity-60' : 'cursor-pointer'}`}
      >
        <input
          type="checkbox"
          checked={form.isIconic}
          disabled={iconicFull && !form.isIconic}
          onChange={(event) => update({ isIconic: event.target.checked })}
          className="mt-1 h-4 w-4 accent-gold-400"
        />
        <span>
          <span className="block text-sm font-medium text-white">Iconic player</span>
          <span className="block text-xs text-white/60">
            {iconicFull && !form.isIconic
              ? `All ${iconicLimit} iconic slots are taken. Unflag another player first.`
              : 'Goes into the captains’ lucky draw and skips the auction.'}
          </span>
        </span>
      </label>

      <Field
        label="Base price"
        hint={
          form.isIconic
            ? 'Not needed: iconic players are not auctioned.'
            : `Leave empty to use ${fallbackPrice.from} (${fallbackPrice.price} points).`
        }
        error={errors.basePrice}
      >
        <input
          type="number"
          inputMode="numeric"
          min={1}
          value={form.isIconic ? '' : basePriceText}
          disabled={form.isIconic}
          onChange={(event) => setBasePriceText(event.target.value)}
          placeholder={String(fallbackPrice.price)}
          className={inputClass}
        />
      </Field>

      <div className="flex gap-3 pt-2">
        <button type="submit" className={`${primaryButtonClass} flex-1`}>
          {player ? 'Save changes' : 'Add player'}
        </button>
        {player && (
          <button type="button" onClick={onCancel} className={secondaryButtonClass}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
