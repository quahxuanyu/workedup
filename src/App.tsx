import { AuthScreen } from './features/auth/AuthScreen'
import { useSession } from './features/auth/useSession'
import { HomeScreen } from './features/home/HomeScreen'

function App() {
  const session = useSession()

  // Still checking storage. Render nothing, so signed-in users don't see a flash of the login form.
  if (session === undefined) return null

  return session ? <HomeScreen email={session.user.email} /> : <AuthScreen />
}

export default App
