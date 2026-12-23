import { errorMessage } from '../../lib/errorMessage'

/** Friendly messages for errors save_template() and the template tables can raise. */
export function templateErrorMessage(error: unknown): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string }
  // Foreign key: an exercise in the draft was deleted from the library meanwhile.
  if (code === '23503') return 'One of these exercises no longer exists. Remove it and save again.'
  // Raised by save_template itself, with a message written for people.
  if (code === '22023' && message) return message
  // Check constraints: name length, reps/seconds > 0, weight >= 0.
  if (code === '23514') return 'Some values are out of range. Check the name and numbers.'
  return errorMessage(error)
}
