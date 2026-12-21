import type { Enums } from '../../lib/database.types'

export type ExerciseType = Enums<'exercise_type'>

export const exerciseTypes: { value: ExerciseType; label: string }[] = [
  { value: 'weighted', label: 'Weighted' },
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'timed', label: 'Timed' },
]

export const exerciseTypeLabel = (type: ExerciseType) =>
  exerciseTypes.find((t) => t.value === type)?.label ?? type
