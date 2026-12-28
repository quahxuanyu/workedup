import type { Dispatch } from 'react'
import { ExerciseImage } from '../exercises/ExerciseImage'
import { exerciseTypeLabel } from '../exercises/exerciseTypes'
import { useExercises } from '../exercises/useExercises'
import { type DraftAction, type DraftExercise, setErrors } from './templateDraft'

type Props = {
  exercise: DraftExercise
  index: number
  count: number
  weightUnit: string
  showErrors: boolean
  dispatch: Dispatch<DraftAction>
}

const iconButton =
  'flex size-11 items-center justify-center rounded-xl text-lg text-zinc-300 transition active:bg-zinc-800 disabled:opacity-25'

/** One exercise in the template: move controls, its sets, and add set / remove exercise. */
export function ExerciseCard({ exercise, index, count, weightUnit, showErrors, dispatch }: Props) {
  const { key, name, type, sets } = exercise
  // Looked up in the cached catalogue rather than copied into the draft: it's never saved.
  const imagePath = useExercises().data?.find((e) => e.id === exercise.exerciseId)?.image_path
  // Columns depend on the type: weighted = reps + weight, bodyweight = reps, timed = seconds.
  const fields =
    type === 'weighted'
      ? ([['reps', 'Reps'], ['weight', `Weight (${weightUnit})`]] as const)
      : type === 'bodyweight'
        ? ([['reps', 'Reps']] as const)
        : ([['seconds', 'Seconds']] as const)
  const grid = fields.length === 2 ? 'grid-cols-[2rem_1fr_1fr_2.75rem]' : 'grid-cols-[2rem_1fr_2.75rem]'

  return (
    <li className="rounded-2xl bg-zinc-900 p-3">
      <div className="flex items-center gap-2">
        {/* The number sits on the picture's corner, which leaves room for the name at 360 px. */}
        <div className="relative shrink-0">
          <ExerciseImage path={imagePath} className="size-14" />
          <span className="absolute -top-1.5 -left-1.5 flex size-6 items-center justify-center rounded-full bg-zinc-700 text-xs font-semibold text-zinc-100 ring-2 ring-zinc-900">
            {index + 1}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold break-words">{name}</h3>
          <p className="text-xs text-zinc-400">{exerciseTypeLabel(type)}</p>
        </div>
        <button
          type="button"
          onClick={() => dispatch({ type: 'moveExercise', key, by: -1 })}
          disabled={index === 0}
          aria-label={`Move ${name} up`}
          className={iconButton}
        >
          ▲
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'moveExercise', key, by: 1 })}
          disabled={index === count - 1}
          aria-label={`Move ${name} down`}
          className={iconButton}
        >
          ▼
        </button>
      </div>

      <div className={`mt-3 grid ${grid} gap-2 px-1 text-xs font-medium text-zinc-400`} aria-hidden="true">
        <span>Set</span>
        {fields.map(([, label]) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <ol className="mt-1 flex flex-col gap-2">
        {sets.map((set, i) => {
          const errors = showErrors ? setErrors(type, set) : {}
          return (
            <li key={set.key} className={`grid ${grid} items-center gap-2`}>
              <span className="text-center text-sm font-semibold text-zinc-400">{i + 1}</span>
              {fields.map(([field, label]) => (
                <input
                  key={field}
                  type="text"
                  // Number keypad on phones. type="number" is avoided: it silently drops
                  // half-typed values and changes on mouse-wheel scroll.
                  inputMode={field === 'weight' ? 'decimal' : 'numeric'}
                  enterKeyHint="next"
                  autoComplete="off"
                  aria-label={`Set ${i + 1} ${label.toLowerCase()}`}
                  aria-invalid={errors[field] || undefined}
                  placeholder={field === 'weight' ? 'optional' : ''}
                  value={set[field]}
                  onChange={(e) =>
                    dispatch({ type: 'updateSet', exerciseKey: key, setKey: set.key, field, value: e.target.value })
                  }
                  className="h-11 w-full min-w-0 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-base outline-none placeholder:text-sm placeholder:text-zinc-600 focus:border-brand focus:ring-1 focus:ring-brand aria-invalid:border-red-500"
                />
              ))}
              <button
                type="button"
                onClick={() => dispatch({ type: 'removeSet', exerciseKey: key, setKey: set.key })}
                disabled={sets.length === 1}
                aria-label={`Remove set ${i + 1} of ${name}`}
                className={iconButton}
              >
                −
              </button>
            </li>
          )
        })}
      </ol>

      {/* Remove sits down here, not in the header, so long names have room at 360 px. */}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: 'addSet', exerciseKey: key })}
          className="h-11 rounded-xl text-sm font-semibold text-brand transition active:bg-zinc-800"
        >
          + Add set
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'removeExercise', key })}
          aria-label={`Remove ${name}`}
          className="h-11 rounded-xl text-sm font-semibold text-red-400 transition active:bg-zinc-800"
        >
          Remove exercise
        </button>
      </div>
    </li>
  )
}
