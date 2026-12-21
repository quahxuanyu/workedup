import { type FormEvent, useState } from 'react'
import { errorMessage } from '../../lib/errorMessage'
import { type Profile, useUpdateProfile } from './useProfile'

const units = [
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'lb', label: 'Pounds (lb)' },
] as const

/**
 * Edits a loaded profile. The form keeps its own draft in state, starting from
 * the saved values; the cache only changes when a save succeeds.
 */
export function ProfileForm({ profile }: { profile: Profile }) {
  const [displayName, setDisplayName] = useState(profile.display_name ?? '')
  const [weightUnit, setWeightUnit] = useState(profile.weight_unit)
  const update = useUpdateProfile()

  // Compare the draft with what's saved, so Save is only enabled when there's something to save.
  const hasChanges =
    displayName.trim() !== (profile.display_name ?? '') || weightUnit !== profile.weight_unit

  // Fields are locked while a save is in flight (or paused offline), so a queued save
  // can't land later and overwrite newer edits.
  function edit(apply: () => void) {
    update.reset() // editing again hides the last "Saved" or error message
    apply()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // A blank name is stored as null ("not set") rather than an empty string.
    update.mutate({ display_name: displayName.trim() || null, weight_unit: weightUnit })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
      <label className="text-sm font-medium text-zinc-300">
        Display name
        <input
          type="text"
          name="display_name"
          autoComplete="nickname"
          maxLength={50}
          placeholder="What should we call you?"
          value={displayName}
          disabled={update.isPending}
          onChange={(e) => edit(() => setDisplayName(e.target.value))}
          className="mt-2 h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-base outline-none placeholder:text-zinc-500 focus:border-brand focus:ring-1 focus:ring-brand"
        />
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-zinc-300">Weight unit</legend>
        {/* Real radio inputs, visually hidden, so keyboard and screen readers work as normal. */}
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-zinc-900 p-1">
          {units.map(({ value, label }) => (
            <label
              key={value}
              className="flex h-11 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold text-zinc-400 transition has-checked:bg-zinc-700 has-checked:text-zinc-100 has-focus-visible:ring-2 has-focus-visible:ring-brand"
            >
              <input
                type="radio"
                name="weight_unit"
                value={value}
                checked={weightUnit === value}
                disabled={update.isPending}
                onChange={() => edit(() => setWeightUnit(value))}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-zinc-400">
          Changing this doesn't convert weights you've already entered.
        </p>
      </fieldset>

      {update.isError && (
        <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {errorMessage(update.error)}
        </p>
      )}
      {/* Live region: kept in the page even when empty, so screen readers reliably announce it. */}
      <p
        role="status"
        className={`-mt-2 min-h-5 text-sm font-medium ${update.isPaused ? 'text-amber-300' : 'text-emerald-400'}`}
      >
        {/* Offline, TanStack Query pauses the save and sends it once the connection is back. */}
        {update.isPaused
          ? "You're offline. This will save when you're back online."
          : update.isSuccess && !hasChanges
            ? 'Saved ✓'
            : ''}
      </p>

      <button
        type="submit"
        disabled={!hasChanges || update.isPending}
        className="h-12 rounded-xl bg-brand font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
      >
        {update.isPending ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}
