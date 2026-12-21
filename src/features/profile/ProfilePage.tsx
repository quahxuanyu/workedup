import { PageHeader } from '../../components/PageHeader'
import { Placeholder } from '../../components/Placeholder'
import { supabase } from '../../lib/supabase'
import { useSession } from '../auth/useSession'

export function ProfilePage() {
  const session = useSession()

  function handleLogOut() {
    // 'local' logs out this device only (the default is every device). It clears the stored
    // session before calling the server, so it works offline too. RequireAuth then redirects.
    void supabase.auth.signOut({ scope: 'local' })
  }

  return (
    <>
      <PageHeader title="Profile" />

      <section className="mt-8 rounded-2xl bg-zinc-900 px-5 py-4">
        <p className="text-sm text-zinc-400">Logged in as</p>
        <p className="mt-1 break-words font-medium">{session?.user.email}</p>
      </section>

      <Placeholder>Display name and kg/lb settings will go here.</Placeholder>

      <button
        type="button"
        onClick={handleLogOut}
        className="mt-8 h-12 w-full rounded-xl border border-zinc-700 font-semibold transition active:scale-[0.98]"
      >
        Log out
      </button>
    </>
  )
}
