import { uuid } from '../../lib/uuid'
import { fromKg, toKg, type WeightUnit } from '../../lib/weight'
import type { Exercise } from '../exercises/useExercises'
import type { ExerciseType } from '../exercises/exerciseTypes'
import type { SaveTemplatePayload, Template, TemplateSet } from './useTemplates'

// ---------------------------------------------------------------------------
// The editor works on a local draft. Nothing is saved until Save, which sends the
// whole draft to save_template() in one go. Number fields are kept as the strings
// the user typed, so a half-typed "22." isn't lost; they're parsed on save.
// `key` is a client-only id so React can track rows while they move around.
// ---------------------------------------------------------------------------

export type DraftSet = {
  key: string
  reps: string
  weight: string // in the draft's unit
  seconds: string
  /** The stored weight and how it was shown, so an untouched weight is saved back exactly. */
  loaded?: { kg: number; text: string }
}

export type DraftExercise = {
  key: string
  exerciseId: string
  name: string
  type: ExerciseType
  sets: DraftSet[]
}

export type Draft = {
  id: string
  name: string
  notes: string
  /** The unit weights are typed in. Fixed when the editor opens, so it can't change mid-edit. */
  unit: WeightUnit
  exercises: DraftExercise[]
}

export type DraftAction =
  | { type: 'setName'; name: string }
  | { type: 'setNotes'; notes: string }
  | { type: 'addExercise'; exercise: Exercise }
  | { type: 'removeExercise'; key: string }
  | { type: 'moveExercise'; key: string; by: -1 | 1 }
  | { type: 'addSet'; exerciseKey: string }
  | { type: 'removeSet'; exerciseKey: string; setKey: string }
  | {
      type: 'updateSet'
      exerciseKey: string
      setKey: string
      field: 'reps' | 'weight' | 'seconds'
      value: string
    }

// Sensible first set for a newly added exercise, so most people only tweak numbers.
const firstSet = (type: ExerciseType): DraftSet => ({
  key: uuid(),
  reps: type === 'timed' ? '' : type === 'bodyweight' ? '10' : '8',
  weight: '',
  seconds: type === 'timed' ? '30' : '',
})

export function emptyDraft(unit: WeightUnit): Draft {
  return { id: uuid(), name: '', notes: '', unit, exercises: [] }
}

export function draftFromTemplate(template: Template, unit: WeightUnit): Draft {
  const str = (n: number | null) => (n === null ? '' : String(n))
  return {
    id: template.id,
    name: template.name,
    notes: template.notes ?? '',
    unit,
    exercises: template.exercises.map((e) => ({
      key: uuid(),
      exerciseId: e.exerciseId,
      name: e.name,
      type: e.type,
      sets: e.sets.map((s) => {
        const kg = s.target_weight
        const weight = kg === null ? '' : String(fromKg(kg, unit))
        return {
          key: uuid(),
          reps: str(s.target_reps),
          weight,
          seconds: str(s.target_seconds),
          loaded: kg === null ? undefined : { kg, text: weight },
        }
      }),
    })),
  }
}

function updateExercise(draft: Draft, key: string, change: (e: DraftExercise) => DraftExercise) {
  return { ...draft, exercises: draft.exercises.map((e) => (e.key === key ? change(e) : e)) }
}

export function draftReducer(draft: Draft, action: DraftAction): Draft {
  switch (action.type) {
    case 'setName':
      return { ...draft, name: action.name }
    case 'setNotes':
      return { ...draft, notes: action.notes }
    case 'addExercise': {
      const { id, name, type } = action.exercise
      return {
        ...draft,
        exercises: [...draft.exercises, { key: uuid(), exerciseId: id, name, type, sets: [firstSet(type)] }],
      }
    }
    case 'removeExercise':
      return { ...draft, exercises: draft.exercises.filter((e) => e.key !== action.key) }
    case 'moveExercise': {
      // Reordering is just swapping two items in the array. Positions are only
      // written on save, from array order, so the unique position rule never sees
      // an in-between state.
      const from = draft.exercises.findIndex((e) => e.key === action.key)
      const to = from + action.by
      if (from < 0 || to < 0 || to >= draft.exercises.length) return draft
      const exercises = [...draft.exercises]
      ;[exercises[from], exercises[to]] = [exercises[to], exercises[from]]
      return { ...draft, exercises }
    }
    case 'addSet':
      return updateExercise(draft, action.exerciseKey, (e) => {
        // Copy the last set's targets: sets in a block are usually the same.
        const last = e.sets.at(-1)
        const next = last ? { ...last, key: uuid() } : firstSet(e.type)
        return { ...e, sets: [...e.sets, next] }
      })
    case 'removeSet':
      return updateExercise(draft, action.exerciseKey, (e) =>
        // Never below one set: save_template rejects an exercise with none.
        e.sets.length <= 1 ? e : { ...e, sets: e.sets.filter((s) => s.key !== action.setKey) },
      )
    case 'updateSet':
      return updateExercise(draft, action.exerciseKey, (e) => ({
        ...e,
        sets: e.sets.map((s) => (s.key === action.setKey ? { ...s, [action.field]: action.value } : s)),
      }))
  }
}

// ---------------------------------------------------------------------------
// Validation and conversion. The limits mirror the database's check constraints
// (reps and seconds > 0, weight >= 0 and fits numeric(6,2)), so a draft that passes
// here won't be rejected by Postgres.
// ---------------------------------------------------------------------------

const MAX_WEIGHT = 9999.99

/** Whole number from 1 to 9999, or null if the text isn't one. */
function parseCount(text: string): number | null {
  if (!/^\d{1,4}$/.test(text.trim())) return null
  const n = Number(text)
  return n >= 1 ? n : null
}

/** Weight with up to 2 decimals (comma or dot), or null if invalid. */
function parseWeight(text: string): number | null {
  const t = text.trim().replace(',', '.')
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null
  const n = Number(t)
  return n <= MAX_WEIGHT ? n : null
}

export type SetErrors = { reps?: boolean; weight?: boolean; seconds?: boolean }

export function setErrors(type: ExerciseType, set: DraftSet): SetErrors {
  if (type === 'timed') return { seconds: parseCount(set.seconds) === null }
  return {
    reps: parseCount(set.reps) === null,
    // Weight is optional: blank is fine, anything else must be a valid number.
    weight: type === 'weighted' && set.weight.trim() !== '' && parseWeight(set.weight) === null,
  }
}

/** Every problem with the draft, as messages. Empty means it's ready to save. */
export function draftProblems(draft: Draft): string[] {
  const problems: string[] = []
  if (!draft.name.trim()) problems.push('Give the template a name.')
  if (draft.exercises.length === 0) problems.push('Add at least one exercise.')
  for (const e of draft.exercises) {
    const bad = e.sets.some((s) => Object.values(setErrors(e.type, s)).some(Boolean))
    if (bad) {
      problems.push(
        e.type === 'timed'
          ? `${e.name}: seconds must be a whole number from 1 to 9999.`
          : `${e.name}: reps must be a whole number from 1 to 9999${
              e.type === 'weighted' ? `, and weight a number up to ${MAX_WEIGHT} (or blank)` : ''
            }.`,
      )
    }
  }
  return problems
}

/**
 * The weight to store, in kg. If it still reads as it did when loaded, send the original
 * back: 60 kg shown as 132.3 lb would otherwise return as 60.01 kg.
 */
function weightInKg(set: DraftSet, unit: WeightUnit): number | null {
  if (set.loaded && set.weight.trim() === set.loaded.text) return set.loaded.kg
  const weight = parseWeight(set.weight)
  return weight === null ? null : toKg(weight, unit)
}

/** Convert a valid draft into the JSON save_template() takes. */
export function toPayload(draft: Draft): SaveTemplatePayload {
  return {
    id: draft.id,
    name: draft.name.trim(),
    notes: draft.notes.trim() || null,
    exercises: draft.exercises.map((e) => ({
      exercise_id: e.exerciseId,
      sets: e.sets.map(
        (s): TemplateSet => ({
          target_reps: e.type === 'timed' ? null : parseCount(s.reps),
          target_weight: e.type === 'weighted' ? weightInKg(s, draft.unit) : null,
          target_seconds: e.type === 'timed' ? parseCount(s.seconds) : null,
        }),
      ),
    })),
  }
}

/**
 * True if the draft differs from the version it started from. Compares what would be
 * saved (ignoring the client-only keys), so typing "60" over "60" isn't a change.
 */
export function isDirty(draft: Draft, initial: Draft): boolean {
  const comparable = (d: Draft) =>
    JSON.stringify({
      name: d.name.trim(),
      notes: d.notes.trim(),
      exercises: d.exercises.map((e) => [e.exerciseId, e.sets.map((s) => [s.reps, s.weight, s.seconds])]),
    })
  return comparable(draft) !== comparable(initial)
}
