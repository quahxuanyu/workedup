import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from './useSession'

/** Wraps every route that needs a logged-in user. */
export function RequireAuth() {
  const session = useSession()
  const location = useLocation()

  // Still reading storage: render nothing rather than bounce a logged-in user to /login.
  if (session === undefined) return null

  if (!session) {
    // replace: don't leave the protected URL in history, or Back would just redirect again.
    // state.from: remember where they were going, so login can send them back there.
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
