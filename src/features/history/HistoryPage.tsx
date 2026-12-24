import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { formatDate, formatDuration, formatTime } from './format'
import { StatusBadge } from './StatusBadge'
import { useHistory } from './useHistory'

/** Finished workouts, newest first. */
export function HistoryPage() {
  const history = useHistory()

  return (
    <>
      <PageHeader title="History" description="Every workout you've finished." />

      <div className="mt-8">
        {history.isPending && (
          <div aria-busy="true" aria-label="Loading history" className="flex flex-col gap-3">
            <div className="h-24 animate-pulse rounded-2xl bg-zinc-900/60" />
            <div className="h-24 animate-pulse rounded-2xl bg-zinc-900/60" />
          </div>
        )}
        {/* Only when there's nothing to show: a failed background refresh keeps the list. */}
        {history.isError && !history.data && (
          <div role="alert" className={errorBoxClass}>
            <p>Couldn't load your history. {errorMessage(history.error)}</p>
            <button type="button" onClick={() => void history.refetch()} className="mt-1 h-11 font-semibold underline">
              Try again
            </button>
          </div>
        )}
        {history.data?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-zinc-800 px-6 py-10 text-center text-zinc-400">
            No workouts yet. Finish one and it will show up here.
          </p>
        )}
        {history.data && history.data.length > 0 && (
          <ul className="flex flex-col gap-3">
            {history.data.map((s) => (
              <li key={s.id}>
                <Link
                  to={`/history/${s.id}`}
                  className="block rounded-2xl bg-zinc-900 px-5 py-4 transition active:bg-zinc-800/60"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0 font-semibold break-words">{s.name}</span>
                    <StatusBadge status={s.status} />
                  </span>
                  <span className="mt-1 block text-sm text-zinc-400">
                    <time dateTime={s.startedAt}>
                      {formatDate(s.startedAt)}, {formatTime(s.startedAt)}
                    </time>
                  </span>
                  <span className="mt-1 block text-sm text-zinc-300">
                    {formatDuration(s.startedAt, s.endedAt)} · {s.doneCount} of {s.setCount} sets
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
