import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { errorBoxClass, primaryButtonClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { uuid } from '../../lib/uuid'
import { ExerciseImage } from '../exercises/ExerciseImage'
import { useExercises } from '../exercises/useExercises'
import { useProfile } from '../profile/useProfile'
import { ElapsedTime } from './ElapsedTime'
import { SetRow } from './SetRow'
import { useActiveWorkout } from './useActiveWorkout'
import {
  type EndInput,
  UntickedSetsError,
  useAddSet,
  useEndWorkout,
  useIsEnding,
  useSaveStatus,
  useTickSet,
} from './useWorkoutSaves'
import {
  countDone,
  groupByExercise,
  nextSetId,
  type Workout,
  type WorkoutExercise,
  type WorkoutSet,
} from './workout'

/** Loads the workout in progress. With none, there's nothing to show, so go home. */
export function WorkoutPage() {
  const active = useActiveWorkout()

  if (active.data) return <LiveWorkout key={active.data.id} workout={active.data} />
  if (active.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading workout" className="flex flex-col gap-4">
        <div className="h-16 animate-pulse rounded-2xl bg-zinc-900/60" />
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-900/60" />
      </div>
    )
  }
  if (active.isError) {
    return (
      <div role="alert" className={errorBoxClass}>
        <p>Couldn't load your workout. {errorMessage(active.error)}</p>
        <button type="button" onClick={() => void active.refetch()} className="mt-1 h-11 font-semibold underline">
          Try again
        </button>
      </div>
    )
  }
  return <Navigate to="/" replace />
}

function LiveWorkout({ workout }: { workout: Workout }) {
  const { sets } = workout
  const [dialog, setDialog] = useState<'finish' | 'end' | null>(null)
  const [rejected, setRejected] = useState<string | null>(null)
  const weightUnit = useProfile().data?.weight_unit ?? 'kg'
  const exercises = useExercises()
  const imageOf = (exercise: WorkoutExercise) =>
    exercises.data?.find((e) => e.id === exercise.sets[0].exercise_id)?.image_path
  const alreadyRunning = Boolean(useLocation().state?.alreadyRunning)
  const navigate = useNavigate()

  const tick = useTickSet(() => setRejected("That change couldn't be saved, so it was undone."))
  const addSet = useAddSet(() => setRejected("The new set couldn't be saved, so it was removed."))
  const end = useEndWorkout()
  const ending = useIsEnding()
  const { waiting } = useSaveStatus()

  const done = countDone(sets)
  const allDone = sets.length > 0 && done === sets.length
  const nextId = nextSetId(sets)

  function toggle(set: WorkoutSet) {
    const ticking = set.completed_at === null
    setRejected(null)
    tick.mutate({
      setId: set.id,
      completedAt: ticking ? new Date().toISOString() : null,
      previous: set.completed_at,
    })
    if (ticking && done + 1 === sets.length) setDialog('finish')
  }

  function handleAddSet(exercise: WorkoutExercise) {
    const last = exercise.sets[exercise.sets.length - 1]
    setRejected(null)
    addSet.mutate({
      sessionId: workout.id,
      set: { ...last, id: uuid(), set_number: last.set_number + 1, completed_at: null },
    })
  }

  function handleEnd(status: EndInput['status']) {
    setDialog(null)
    setRejected(null)
    end.mutate(
      {
        sessionId: workout.id,
        startedAt: workout.startedAt,
        endedAt: new Date().toISOString(),
        status,
      },
      { onSuccess: () => void navigate('/', { replace: true }) },
    )
  }

  return (
    <>
      <header className="sticky top-0 z-10 -mx-6 -mt-10 mb-4 border-b border-zinc-800 bg-zinc-950/95 px-6 pt-3 pb-3 backdrop-blur md:-mx-10 md:px-10">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight">{workout.name}</h1>
            <p className="text-sm text-zinc-300">
              <ElapsedTime startedAt={workout.startedAt} /> · {done} of {sets.length} sets
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialog(allDone ? 'finish' : 'end')}
            disabled={ending}
            className="h-11 shrink-0 rounded-xl border border-zinc-700 px-5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-40"
          >
            {ending ? 'Saving…' : allDone ? 'Finish' : 'End'}
          </button>
        </div>
        <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-brand transition-[width]"
            style={{ width: `${sets.length ? (done / sets.length) * 100 : 0}%` }}
          />
        </div>
        {/* In the sticky header, so these are visible wherever you've scrolled to. */}
        {waiting && (
          <p role="status" className="mt-2 text-sm font-medium text-amber-300">
            No connection. Saving when you're back online, so keep this page open.
          </p>
        )}
        {rejected && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-300">
            {rejected}
          </p>
        )}
        {end.isError && !ending && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-300">
            {end.error instanceof UntickedSetsError
              ? "Some sets aren't ticked, so the workout wasn't finished."
              : `Couldn't end the workout. ${errorMessage(end.error)}`}
          </p>
        )}
      </header>

      {alreadyRunning && (
        <p className="mb-4 rounded-xl bg-zinc-900 px-4 py-3 text-sm text-zinc-300">
          You already had this workout in progress. End it to start another.
        </p>
      )}

      <div className="flex flex-col gap-4">
        {groupByExercise(sets).map((exercise) => (
          <section
            key={exercise.position}
            aria-labelledby={`exercise-${exercise.position}`}
            className="rounded-2xl bg-zinc-900 p-3"
          >
            <div className="flex items-center gap-3 px-1 pb-2">
              <ExerciseImage path={imageOf(exercise)} className="size-14" />
              <h2 id={`exercise-${exercise.position}`} className="min-w-0 flex-1 font-semibold break-words">
                {exercise.name}
              </h2>
              <span className="shrink-0 text-sm text-zinc-400">
                {countDone(exercise.sets)} / {exercise.sets.length}
              </span>
            </div>
            <ol className="flex flex-col gap-1">
              {exercise.sets.map((set) => (
                <SetRow
                  key={set.id}
                  set={set}
                  weightUnit={weightUnit}
                  isNext={set.id === nextId}
                  disabled={ending}
                  onToggle={() => toggle(set)}
                />
              ))}
            </ol>
            <button
              type="button"
              onClick={() => handleAddSet(exercise)}
              disabled={ending}
              aria-label={`Add set to ${exercise.name}`}
              className="mt-1 h-11 w-full rounded-xl text-sm font-semibold text-brand transition active:bg-zinc-800 disabled:opacity-40"
            >
              + Add set
            </button>
          </section>
        ))}
      </div>

      {allDone && (
        <button
          type="button"
          onClick={() => setDialog('finish')}
          disabled={ending}
          className={`mt-6 w-full ${primaryButtonClass}`}
        >
          {ending ? 'Saving…' : 'Finish workout'}
        </button>
      )}

      {/* allDone is checked again: a refused tick can undo the last set while this is open. */}
      {dialog === 'finish' && allDone && (
        <ConfirmDialog
          title={`All ${sets.length} sets done!`}
          body="Finish and save this workout?"
          primary={{ label: 'Finish workout', onClick: () => handleEnd('completed') }}
          secondary={{ label: 'Not yet', onClick: () => setDialog(null) }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog === 'end' && (
        <ConfirmDialog
          title="End workout early?"
          body={`${done} of ${sets.length} sets done. The rest will be saved as skipped.`}
          primary={{ label: 'Keep going', onClick: () => setDialog(null) }}
          secondary={{ label: 'End workout', onClick: () => handleEnd('ended_early'), danger: true }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  )
}
