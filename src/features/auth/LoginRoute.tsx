import { type Location, Navigate, useLocation } from 'react-router'
import { AuthScreen } from './AuthScreen'
import { useSession } from './useSession'

/** /login: the auth screen, or away from it once there's a session. */
export function LoginRoute() {
  const session = useSession()
  const location = useLocation()

  if (session === undefined) return null

  if (session) {
    // Back to the page RequireAuth sent them from, or home.
    const from = (location.state as { from?: Location } | null)?.from
    return <Navigate to={from ? from.pathname + from.search : '/'} replace />
  }

  return <AuthScreen />
}
