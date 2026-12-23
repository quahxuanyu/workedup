import { Link } from 'react-router'
import { ElapsedTime } from './ElapsedTime'
import { countDone, type Workout } from './workout'

/** Replaces the Start buttons while a workout is in progress. */
export function ResumeBanner({ workout }: { workout: Workout }) {
  return (
    <section
      aria-label="Workout in progress"
      className="mt-8 rounded-2xl border border-brand/40 bg-brand/10 p-5"
    >
      <h2 className="font-semibold break-words">{workout.name} in progress</h2>
      <p className="mt-1 text-sm text-zinc-300">
        {countDone(workout.sets)} of {workout.sets.length} sets ·{' '}
        <ElapsedTime startedAt={workout.startedAt} />
      </p>
      <Link
        to="/workout"
        className="mt-4 flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white transition active:scale-[0.98]"
      >
        Resume workout
      </Link>
    </section>
  )
}
