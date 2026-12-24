import { Link, useParams } from 'react-router'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { useProfile } from '../profile/useProfile'
import { countDone, groupByExercise, targetText } from '../session/workout'
import { formatDate, formatDuration, formatTime } from './format'
import { StatusBadge } from './StatusBadge'
import { type SessionDetail, useHistoryDetail } from './useHistory'

export function HistoryDetailPage() {
  const { id = '' } = useParams()
  const session = useHistoryDetail(id)

  return (
    <>
      <Link to="/history" className="-mt-3 -ml-1 inline-flex h-11 items-center px-1 text-sm font-semibold text-brand">
        ‹ History
      </Link>
      {session.isPending && (
        <div aria-busy="true" aria-label="Loading workout" className="mt-2 flex flex-col gap-4">
          <div className="h-20 animate-pulse rounded-2xl bg-zinc-900/60" />
          <div className="h-48 animate-pulse rounded-2xl bg-zinc-900/60" />
        </div>
      )}
      {session.isError && !session.data && (
        <div role="alert" className={`mt-2 ${errorBoxClass}`}>
          <p>Couldn't load this workout. {errorMessage(session.error)}</p>
          <button type="button" onClick={() => void session.refetch()} className="mt-1 h-11 font-semibold underline">
            Try again
          </button>
        </div>
      )}
      {session.data === null && (
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Workout not found</h1>
      )}
      {session.data && <Detail session={session.data} />}
    </>
  )
}

function Detail({ session }: { session: SessionDetail }) {
  const weightUnit = useProfile().data?.weight_unit ?? 'kg'

  return (
    <>
      <header className="mt-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-3xl font-bold tracking-tight break-words">{session.name}</h1>
          <span className="mt-2 flex shrink-0">
            <StatusBadge status={session.status} />
          </span>
        </div>
        <p className="mt-2 text-zinc-400">
          <time dateTime={session.startedAt}>
            {formatDate(session.startedAt)}, {formatTime(session.startedAt)}
          </time>
        </p>
        <p className="mt-1 text-zinc-300">
          {formatDuration(session.startedAt, session.endedAt)} · {countDone(session.sets)} of{' '}
          {session.sets.length} sets
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-4">
        {groupByExercise(session.sets).map((exercise) => (
          <section
            key={exercise.position}
            aria-labelledby={`exercise-${exercise.position}`}
            className="rounded-2xl bg-zinc-900 px-5 py-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 id={`exercise-${exercise.position}`} className="min-w-0 font-semibold break-words">
                {exercise.name}
              </h2>
              <span className="shrink-0 text-sm text-zinc-400">
                {countDone(exercise.sets)} / {exercise.sets.length}
              </span>
            </div>
            <ol className="mt-2 divide-y divide-zinc-800">
              {exercise.sets.map((set) => (
                <li key={set.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-5 shrink-0 text-sm font-semibold text-zinc-400">
                    {set.set_number}
                  </span>
                  <span className={`min-w-0 flex-1 ${set.completed_at ? '' : 'text-zinc-400'}`}>
                    {targetText(set, weightUnit)}
                  </span>
                  {/* Words as well as colour, so it doesn't depend on telling colours apart. */}
                  {set.completed_at ? (
                    <span className="shrink-0 text-sm font-semibold text-emerald-300">✓ Done</span>
                  ) : (
                    <span className="shrink-0 text-sm text-zinc-400">Skipped</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  )
}
