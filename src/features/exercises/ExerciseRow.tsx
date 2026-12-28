import { ExerciseImage } from './ExerciseImage'
import { exerciseTypeLabel } from './exerciseTypes'
import type { Exercise } from './useExercises'

export function ExerciseRow({ exercise }: { exercise: Exercise }) {
  return (
    <li className="flex items-center gap-4 px-3 py-3">
      <ExerciseImage path={exercise.image_path} className="size-18" />
      <div className="min-w-0">
        <p className="font-medium break-words">{exercise.name}</p>
        <p className="text-sm text-zinc-400">{exerciseTypeLabel(exercise.type)}</p>
      </div>
    </li>
  )
}
