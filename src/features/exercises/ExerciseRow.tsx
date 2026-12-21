import { type FormEvent, useState } from 'react'
import { OfflineNote } from '../../components/OfflineNote'
import { errorBoxClass, inputClass, secondaryButtonClass } from '../../components/formStyles'
import { exerciseErrorMessage } from './exerciseErrorMessage'
import { exerciseTypeLabel } from './exerciseTypes'
import { type Exercise, useDeleteExercise, useRenameExercise } from './useExercises'

type Props = {
  exercise: Exercise
  exercises: Exercise[]
  editing: boolean
  onEdit: () => void
  onDone: () => void
}

/** One exercise: shows its name and type, or, while editing, rename and delete controls. */
export function ExerciseRow({ exercise, exercises, editing, onEdit, onDone }: Props) {
  if (!editing) {
    return (
      <li className="flex min-h-16 items-center justify-between gap-3 px-4 py-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{exercise.name}</p>
          <p className="text-sm text-zinc-400">{exerciseTypeLabel(exercise.type)}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${exercise.name}`}
          className="h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-brand"
        >
          Edit
        </button>
      </li>
    )
  }
  return <EditExercise exercise={exercise} exercises={exercises} onDone={onDone} />
}

function EditExercise({
  exercise,
  exercises,
  onDone,
}: {
  exercise: Exercise
  exercises: Exercise[]
  onDone: () => void
}) {
  const [name, setName] = useState(exercise.name)
  const [clientError, setClientError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const rename = useRenameExercise()
  const remove = useDeleteExercise()
  const busy = rename.isPending || remove.isPending

  function handleRename(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed === exercise.name) return onDone()

    // Same case-insensitive check as adding, ignoring this exercise itself (so "squat" -> "Squat" is fine).
    const clash = exercises.find(
      (e) => e.id !== exercise.id && e.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (clash) {
      setClientError(`You already have an exercise called "${clash.name}".`)
      return
    }
    rename.mutate({ id: exercise.id, name: trimmed }, { onSuccess: onDone })
  }

  const error =
    clientError ||
    (rename.isError ? exerciseErrorMessage(rename.error, name.trim()) : '') ||
    (remove.isError ? exerciseErrorMessage(remove.error) : '')

  return (
    <li className="bg-zinc-900 px-4 py-4">
      <form onSubmit={handleRename} className="flex flex-col gap-3">
        <label className="text-sm font-medium text-zinc-300">
          Name
          <input
            type="text"
            required
            maxLength={100}
            autoComplete="off"
            autoFocus
            value={name}
            disabled={busy}
            onChange={(e) => {
              setName(e.target.value)
              setClientError('')
              rename.reset()
            }}
            className={`mt-2 ${inputClass}`}
          />
        </label>
        <p className="text-sm text-zinc-400">Type: {exerciseTypeLabel(exercise.type)}</p>

        {error && (
          <p role="alert" className={errorBoxClass}>
            {error}
          </p>
        )}
        <OfflineNote show={rename.isPaused || remove.isPaused} />

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!name.trim() || busy}
            className="h-11 flex-1 rounded-xl bg-brand text-sm font-semibold text-white disabled:opacity-40"
          >
            {rename.isPending ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={onDone} disabled={busy} className={secondaryButtonClass}>
            Cancel
          </button>
        </div>

        {/* Two taps to delete, so a slip of the thumb can't remove an exercise. */}
        {confirmingDelete ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-red-500/10 px-3 py-2">
            <p className="text-sm text-red-200">Delete "{exercise.name}"?</p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => remove.mutate(exercise.id)}
                disabled={busy}
                className="h-11 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                {remove.isPending ? 'Deleting…' : 'Delete'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingDelete(false)
                  remove.reset()
                }}
                disabled={busy}
                className="h-11 px-3 text-sm font-semibold text-zinc-300"
              >
                Keep
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            disabled={busy}
            className="h-11 self-start text-sm font-semibold text-red-400"
          >
            Delete exercise
          </button>
        )}
      </form>
    </li>
  )
}
