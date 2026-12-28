import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { ExerciseRow } from './ExerciseRow'
import { useExercises } from './useExercises'

/** The shared catalogue. Browse only: exercises are managed in the database. */
export function ExercisesPage() {
  const exercises = useExercises()

  return (
    <>
      <Link to="/" className="-ml-1 inline-flex h-11 items-center px-1 text-sm font-semibold text-brand">
        ‹ Workouts
      </Link>
      <PageHeader title="Exercises" description="Everything you can add to a template." />

      {exercises.isPending && (
        <div aria-busy="true" className="mt-8 h-72 animate-pulse rounded-2xl bg-zinc-900/60" />
      )}

      {exercises.isError && !exercises.data && (
        <div role="alert" className={`mt-8 ${errorBoxClass}`}>
          <p>Couldn't load the exercises. {errorMessage(exercises.error)}</p>
          <button
            type="button"
            onClick={() => void exercises.refetch()}
            className="mt-1 h-11 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {exercises.data && (
        <>
          <ul className="mt-8 divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
            {exercises.data.map((exercise) => (
              <ExerciseRow key={exercise.id} exercise={exercise} />
            ))}
          </ul>
          <Link to="/credits" className="mt-4 inline-flex h-11 items-center text-sm text-zinc-400 underline">
            Picture credits
          </Link>
        </>
      )}
    </>
  )
}
