import { useState, type ReactNode } from 'react'

export const inputClass =
  'w-full rounded-lg border border-white/10 bg-night-950/60 px-3 py-2 text-sm text-white placeholder:text-white/30 transition focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50'

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gold-400 px-4 py-2 text-sm font-semibold text-night-950 transition hover:bg-gold-300 focus-visible:ring-2 focus-visible:ring-gold-300/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'

export const secondaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-sm text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-gold-300/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string
  children: ReactNode
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-white/70">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-sm text-red-300">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-white/50">{hint}</span>
      )}
    </label>
  )
}

interface PanelProps {
  title: string
  description?: ReactNode
  children: ReactNode
}

export function Panel({ title, description, children }: PanelProps) {
  return (
    <section className="rounded-xl border border-white/10 bg-night-900/60 p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-white/60">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

interface NumberFieldProps {
  label: string
  hint?: ReactNode
  value: number
  min: number
  max?: number
  onChange: (value: number) => void
}

function isAllowed(text: string, min: number, max?: number): boolean {
  const value = Number(text)
  return text.trim() !== '' && Number.isInteger(value) && value >= min && (max === undefined || value <= max)
}

// Keeps the typed text locally so the field can be cleared while typing;
// only valid whole numbers reach onChange.
export function NumberField({ label, hint, value, min, max, onChange }: NumberFieldProps) {
  const [draft, setDraft] = useState(String(value))
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    setDraft(String(value))
  }

  const error = isAllowed(draft, min, max)
    ? undefined
    : max === undefined
      ? `Enter a whole number of at least ${min}.`
      : `Enter a whole number from ${min} to ${max}.`

  return (
    <Field label={label} hint={hint} error={error}>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        className={inputClass}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          if (isAllowed(next, min, max)) onChange(Number(next))
        }}
        onBlur={() => setDraft(String(value))}
      />
    </Field>
  )
}
