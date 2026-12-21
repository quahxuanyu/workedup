import { errorMessage } from '../../lib/errorMessage'
import { ExerciseInUseError } from './useExercises'

/** Friendly messages for the errors our schema can raise on the exercises table. */
export function exerciseErrorMessage(error: unknown, name?: string): string {
  if (error instanceof ExerciseInUseError) {
    const where = error.templateNames.length
      ? `in ${listNames(error.templateNames)}`
      : 'in a template'
    return `This exercise is used ${where}. Remove it from there before deleting it.`
  }

  // Postgres error codes, passed through by Supabase.
  const code = (error as { code?: string } | null)?.code
  if (code === '23505') return `You already have an exercise called "${name}".` // unique (user_id, name)
  if (code === '23514') return 'Names must be 1 to 100 characters.' // the length check constraint

  return errorMessage(error)
}

function listNames(names: string[]) {
  const quoted = names.map((n) => `"${n}"`)
  return quoted.length === 1
    ? quoted[0]
    : `${quoted.slice(0, -1).join(', ')} and ${quoted.at(-1)}`
}
