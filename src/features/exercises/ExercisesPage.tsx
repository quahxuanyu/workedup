import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { AddExerciseForm } from './AddExerciseForm'
import { ExerciseRow } from './ExerciseRow'
import { useExercises } from './useExercises'

export function ExercisesPage() {
  const exercises = useExercises()
  // Only one row is edited at a time; opening another closes the first.
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <>
      <Link to="/" className="-ml-1 inline-flex h-11 items-center px-1 text-sm font-semibold text-brand">
        ‹ Workouts
      </Link>
      <PageHeader title="Exercises" description="The building blocks of your templates." />

      {exercises.isPending && (
        <div aria-busy="true" className="mt-8 h-72 animate-pulse rounded-2xl bg-zinc-900/60" />
      )}

      {exercises.isError && (
        <div role="alert" className={`mt-8 ${errorBoxClass}`}>
          <p>Couldn't load your exercises. {errorMessage(exercises.error)}</p>
          <button
            type="button"
            onClick={() => void exercises.refetch()}
            className="mt-1 h-11 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {exercises.isSuccess && (
        <>
          <AddExerciseForm exercises={exercises.data} />

          <h2 className="mt-10 font-semibold">
            Your exercises <span className="text-zinc-400">({exercises.data.length})</span>
          </h2>
          {exercises.data.length === 0 ? (
            <p className="mt-3 text-zinc-400">None yet. Add your first one above.</p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
              {exercises.data.map((exercise) => (
                <ExerciseRow
                  key={exercise.id}
                  exercise={exercise}
                  exercises={exercises.data}
                  editing={editingId === exercise.id}
                  onEdit={() => setEditingId(exercise.id)}
                  onDone={() => setEditingId(null)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}
