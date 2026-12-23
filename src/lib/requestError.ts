/** A failed Supabase request that remembers its HTTP status and Postgres error code. */
export class RequestError extends Error {
  status: number
  code: string

  constructor(error: { message: string; code?: string }, status: number) {
    super(error.message)
    this.name = 'RequestError'
    this.status = status
    this.code = error.code ?? ''
  }
}

/**
 * True when the server never gave a real answer, so the same request may well work later:
 * no connection or a timeout (supabase-js reports status 0), rate limiting, or a 5xx.
 * Anything else means the server understood the request and said no.
 */
export function isTemporary(error: unknown): boolean {
  if (!(error instanceof RequestError)) return false
  return error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500
}
