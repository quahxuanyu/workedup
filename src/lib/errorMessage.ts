/** A message worth showing a user for a failed Supabase request. */
export function errorMessage(error: unknown): string {
  // fetch() itself failed: offline, or Supabase is unreachable.
  if (!navigator.onLine || (error instanceof Error && /fetch/i.test(error.message))) {
    return "Can't reach the server. Check your connection and try again."
  }
  return 'Something went wrong. Please try again.'
}
