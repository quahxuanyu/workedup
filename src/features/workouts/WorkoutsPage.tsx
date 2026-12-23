import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { useExercises } from '../exercises/useExercises'
import { ResumeBanner } from '../session/ResumeBanner'
import { useActiveWorkout } from '../session/useActiveWorkout'
import { TemplateCard } from '../templates/TemplateCard'
import { useTemplates } from '../templates/useTemplates'

export function WorkoutsPage() {
  const templates = useTemplates()
  // Same query key as the Exercises page, so both share one cached list.
  const exercises = useExercises()
  const active = useActiveWorkout()

  return (
    <>
      <PageHeader title="Workouts" description="Pick a routine and start training." />

      {active.data && <ResumeBanner workout={active.data} />}

      <section aria-label="Your templates" className="mt-8">
        {templates.isPending && (
          <div aria-busy="true" className="flex flex-col gap-3">
            <div className="h-[4.5rem] animate-pulse rounded-2xl bg-zinc-900/60" />
            <div className="h-[4.5rem] animate-pulse rounded-2xl bg-zinc-900/60" />
          </div>
        )}
        {templates.isError && (
          <div role="alert" className={errorBoxClass}>
            <p>Couldn't load your templates. {errorMessage(templates.error)}</p>
            <button type="button" onClick={() => void templates.refetch()} className="mt-1 h-11 font-semibold underline">
              Try again
            </button>
          </div>
        )}
        {templates.isSuccess &&
          (templates.data.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-zinc-800 px-6 py-10 text-center text-zinc-400">
              No templates yet. Create one to plan your first workout.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {templates.data.map((t) => (
                <TemplateCard
                  key={t.id}
                  template={t}
                  // If the check itself failed, still offer Start: the database
                  // refuses a second workout and we open the running one instead.
                  showStart={!active.isPending && !active.data}
                />
              ))}
            </ul>
          ))}

        <Link
          to="/templates/new"
          className="mt-4 flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white transition active:scale-[0.98]"
        >
          + New template
        </Link>
      </section>

      <Link
        to="/exercises"
        className="mt-8 flex min-h-16 items-center justify-between rounded-2xl border border-zinc-800 px-5 py-3 transition active:scale-[0.99]"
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
