import { type FormEvent, useState } from 'react'
import { OfflineNote } from '../../components/OfflineNote'
import { SegmentedControl } from '../../components/SegmentedControl'
import { errorBoxClass, inputClass, primaryButtonClass } from '../../components/formStyles'
import { exerciseErrorMessage } from './exerciseErrorMessage'
import { type ExerciseType, exerciseTypes } from './exerciseTypes'
import { type Exercise, useAddExercise } from './useExercises'

export function AddExerciseForm({ exercises }: { exercises: Exercise[] }) {
  const [name, setName] = useState('')
  const [type, setType] = useState<ExerciseType>('weighted')
  const [clientError, setClientError] = useState('')
  const [lastAdded, setLastAdded] = useState('')
  const add = useAddExercise()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    setLastAdded('')
    add.reset()

    // The database only rejects exact duplicates ("Squat" twice). Catch "squat" vs "Squat"
    // here too, since to a person those are the same exercise.
    const existing = exercises.find((e) => e.name.toLowerCase() === trimmed.toLowerCase())
    if (existing) {
      setClientError(`You already have an exercise called "${existing.name}".`)
      return
    }
    setClientError('')

    add.mutate(
      { name: trimmed, type },
      {
        onSuccess: () => {
          setName('')
          setLastAdded(trimmed)
        },
      },
    )
  }

  const error = clientError || (add.isError ? exerciseErrorMessage(add.error, name.trim()) : '')

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4 rounded-2xl bg-zinc-900/60 p-4">
      <h2 className="font-semibold">Add an exercise</h2>
      <label className="text-sm font-medium text-zinc-300">
        Name
        <input
          type="text"
          name="name"
          required
          maxLength={100}
          autoComplete="off"
          placeholder="e.g. Deadlift"
          value={name}
          disabled={add.isPending}
          onChange={(e) => {
            setName(e.target.value)
            setClientError('')
            setLastAdded('')
            add.reset()
          }}
          className={`mt-2 ${inputClass}`}
        />
      </label>

      <SegmentedControl
        name="type"
        legend="Type"
        options={exerciseTypes}
        value={type}
        onChange={setType}
        disabled={add.isPending}
      />

      {error && (
        <p role="alert" className={errorBoxClass}>
          {error}
        </p>
      )}
      <OfflineNote show={add.isPaused} />
      <p role="status" className="min-h-5 text-sm font-medium text-emerald-400 empty:min-h-0">
        {lastAdded ? `Added "${lastAdded}" ✓` : ''}
      </p>

      <button type="submit" disabled={!name.trim() || add.isPending} className={primaryButtonClass}>
        {add.isPending ? 'Adding…' : 'Add exercise'}
      </button>
    </form>
  )
}
