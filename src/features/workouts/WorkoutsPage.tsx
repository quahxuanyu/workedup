import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { Placeholder } from '../../components/Placeholder'
import { useExercises } from '../exercises/useExercises'

export function WorkoutsPage() {
  // Same query key as the Exercises page, so both share one cached list.
  const exercises = useExercises()

  return (
    <>
      <PageHeader title="Workouts" description="Pick a routine and start training." />
      <Placeholder>Your workout templates will appear here.</Placeholder>

      <Link
        to="/exercises"
        className="mt-6 flex min-h-16 items-center justify-between rounded-2xl bg-zinc-900 px-5 py-3 transition active:scale-[0.99]"
      >
        <span>
          <span className="block font-semibold">Exercise library</span>
          <span className="block text-sm text-zinc-400">
            {exercises.isSuccess
              ? `${exercises.data.length} exercise${exercises.data.length === 1 ? '' : 's'}`
              : 'Add and manage your exercises'}
          </span>
        </span>
        <span aria-hidden="true" className="text-xl text-zinc-500">
          ›
        </span>
      </Link>
    </>
  )
}
