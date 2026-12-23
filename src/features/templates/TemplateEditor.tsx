import { type FormEvent, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate } from 'react-router'
import { OfflineNote } from '../../components/OfflineNote'
import { errorBoxClass, inputClass, primaryButtonClass } from '../../components/formStyles'
import { useProfile } from '../profile/useProfile'
import { ExerciseCard } from './ExerciseCard'
import { ExercisePicker } from './ExercisePicker'
import { type Draft, draftProblems, draftReducer, isDirty, toPayload } from './templateDraft'
import { templateErrorMessage } from './templateErrorMessage'
import { UnsavedChangesDialog } from './UnsavedChangesDialog'
import { useSaveTemplate } from './useTemplates'

export function TemplateEditor({ initial, isNew }: { initial: Draft; isNew: boolean }) {
  // Both read `initial` only on the first render: later props (e.g. after a background
  // refetch) are ignored, so the draft and the "unsaved changes" baseline stay put.
  const [draft, dispatch] = useReducer(draftReducer, initial)
  const [baseline] = useState(initial)
  const [showProblems, setShowProblems] = useState(false)
  const problemsRef = useRef<HTMLDivElement>(null)
  const leavingAfterSave = useRef(false)
  const save = useSaveTemplate()
  const navigate = useNavigate()
  const weightUnit = useProfile().data?.weight_unit ?? 'kg'

  const dirty = isDirty(draft, baseline)
  const problems = draftProblems(draft)
  const inTemplate = useMemo(() => new Set(draft.exercises.map((e) => e.exerciseId)), [draft.exercises])

  // Leaving with unsaved changes: in-app navigation (tabs, Back) is caught by useBlocker;
  // closing or reloading the tab by the browser's own beforeunload prompt.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leavingAfterSave.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function handleSave(event?: FormEvent) {
    event?.preventDefault()
    if (problems.length > 0) {
      setShowProblems(true)
      // Move focus to the list of problems, so screen readers read it and it's scrolled into view.
      requestAnimationFrame(() => problemsRef.current?.focus())
      return
    }
    save.mutate(toPayload(draft), {
      onSuccess: () => {
        leavingAfterSave.current = true // saved, so don't ask about unsaved changes
        navigate('/')
      },
    })
  }

  const busy = save.isPending

  return (
    <form onSubmit={handleSave} noValidate>
      {/* Sticky bar: Save stays in reach however long the template gets. */}
      <div className="sticky top-0 z-10 -mx-6 -mt-10 mb-6 flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950/95 px-6 py-2 backdrop-blur md:-mx-10 md:px-10">
        <Link to="/" className="-ml-1 inline-flex h-11 items-center px-1 text-sm font-semibold text-brand">
          ‹ Workouts
        </Link>
        <button type="submit" disabled={busy} className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white disabled:opacity-40">
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>

      <h1 className="text-3xl font-bold tracking-tight">{isNew ? 'New template' : 'Edit template'}</h1>

      {showProblems && problems.length > 0 && (
        <div ref={problemsRef} tabIndex={-1} role="alert" className={`mt-6 ${errorBoxClass} outline-none`}>
          <p className="font-semibold">Fix these to save:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {save.isError && (
        <p role="alert" className={`mt-6 ${errorBoxClass}`}>
          {templateErrorMessage(save.error)}
        </p>
      )}
      <div className="mt-4">
        <OfflineNote show={save.isPaused} />
      </div>

      <div className="mt-4 flex flex-col gap-4">
        <label className="text-sm font-medium text-zinc-300">
          Name
          <input
            type="text"
            required
            maxLength={100}
            autoComplete="off"
            placeholder="e.g. Push day"
            aria-invalid={(showProblems && !draft.name.trim()) || undefined}
            value={draft.name}
            disabled={busy}
            onChange={(e) => dispatch({ type: 'setName', name: e.target.value })}
            className={`mt-2 ${inputClass} aria-invalid:border-red-500`}
          />
        </label>
        <label className="text-sm font-medium text-zinc-300">
          Notes <span className="font-normal text-zinc-500">(optional)</span>
          <input
            type="text"
            maxLength={200}
            autoComplete="off"
            placeholder="e.g. Chest, shoulders, triceps"
            value={draft.notes}
            disabled={busy}
            onChange={(e) => dispatch({ type: 'setNotes', notes: e.target.value })}
            className={`mt-2 ${inputClass}`}
          />
        </label>
      </div>

      <h2 className="mt-8 font-semibold">
        Exercises <span className="text-zinc-400">({draft.exercises.length})</span>
      </h2>
      {/* fieldset disabled: locks every input and button inside while saving.
          min-w-0: browsers give fieldsets a min-width of their content, which would
          push the cards wider than a phone screen. */}
      <fieldset disabled={busy} className="mt-3 flex min-w-0 flex-col gap-3">
        {draft.exercises.length > 0 && (
          <ol className="flex flex-col gap-3">
            {draft.exercises.map((exercise, i) => (
              <ExerciseCard
                key={exercise.key}
                exercise={exercise}
                index={i}
                count={draft.exercises.length}
                weightUnit={weightUnit}
                showErrors={showProblems}
                dispatch={dispatch}
              />
            ))}
          </ol>
        )}
        <ExercisePicker inTemplate={inTemplate} onPick={(exercise) => dispatch({ type: 'addExercise', exercise })} />
      </fieldset>

      <button type="submit" disabled={busy} className={`mt-8 w-full ${primaryButtonClass}`}>
        {busy ? 'Saving…' : 'Save template'}
      </button>

      {blocker.state === 'blocked' && (
        <UnsavedChangesDialog onDiscard={() => blocker.proceed()} onStay={() => blocker.reset()} />
      )}
    </form>
  )
}
