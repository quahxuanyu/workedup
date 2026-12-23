import { useState } from 'react'
import { Link } from 'react-router'
import { inputClass } from '../../components/formStyles'
import { exerciseTypeLabel } from '../exercises/exerciseTypes'
import { type Exercise, useExercises } from '../exercises/useExercises'

/** "Add exercise" button that opens a searchable list of the user's library. */
export function ExercisePicker({
  inTemplate,
  onPick,
}: {
  inTemplate: Set<string>
  onPick: (exercise: Exercise) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const exercises = useExercises()

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-12 w-full rounded-xl border border-dashed border-zinc-700 font-semibold text-brand transition active:scale-[0.99]"
      >
        + Add exercise
      </button>
    )
  }

  const matches = (exercises.data ?? []).filter((e) =>
    e.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <section aria-label="Add an exercise" className="rounded-2xl border border-zinc-800 p-3">
      <div className="flex items-center gap-2">
        <input
          type="search"
          autoFocus
          placeholder="Search your exercises"
          aria-label="Search your exercises"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-12 shrink-0 px-3 text-sm font-semibold text-zinc-300"
        >
          Close
        </button>
      </div>

      {exercises.isPending && <p className="mt-3 text-sm text-zinc-400">Loading…</p>}
      {exercises.isError && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          Couldn't load your exercises.
        </p>
      )}

      {exercises.isSuccess && (
        <>
          {matches.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-400">
              {exercises.data.length === 0 ? 'Your library is empty.' : 'No exercises match.'}
            </p>
          ) : (
            <ul className="mt-2 max-h-80 overflow-y-auto">
              {matches.map((exercise) => (
                <li key={exercise.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(exercise)
                      setOpen(false)
                      setSearch('')
                    }}
                    className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition active:bg-zinc-800"
                  >
                    <span className="font-medium">{exercise.name}</span>
                    <span className="shrink-0 text-xs text-zinc-400">
                      {inTemplate.has(exercise.id) ? 'Already added · ' : ''}
                      {exerciseTypeLabel(exercise.type)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/exercises"
            className="mt-2 inline-flex h-11 items-center px-3 text-sm font-semibold text-brand"
          >
            Manage exercise library ›
          </Link>
        </>
      )}
    </section>
  )
}
