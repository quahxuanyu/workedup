import { useSession } from './useSession'

/**
 * The logged-in user's id. Only for pages inside RequireAuth, where a session
 * always exists; anywhere else it's a bug, so it fails loudly.
 */
export function useUserId(): string {
  const session = useSession()
  if (!session) throw new Error('useUserId used outside a protected route')
  return session.user.id
}
