import { PageHeader } from '../../components/PageHeader'
import { errorMessage } from '../../lib/errorMessage'
import { supabase } from '../../lib/supabase'
import { useSession } from '../auth/useSession'
import { ProfileForm } from './ProfileForm'
import { useProfile } from './useProfile'

export function ProfilePage() {
  const session = useSession()
  const profile = useProfile()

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

      {profile.isPending && (
        <div aria-busy="true" className="mt-8 h-64 animate-pulse rounded-2xl bg-zinc-900/60" />
      )}

      {profile.isError && (
        <div role="alert" className="mt-8 rounded-2xl bg-red-500/10 px-5 py-4 text-sm text-red-300">
          <p>Couldn't load your profile. {errorMessage(profile.error)}</p>
          <button
            type="button"
            onClick={() => void profile.refetch()}
            className="mt-2 h-11 font-semibold text-red-200 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Mounted only once the data is here, so the form's draft starts from the saved values. */}
      {profile.isSuccess && <ProfileForm profile={profile.data} />}

      <button
        type="button"
        onClick={handleLogOut}
        className="mt-10 h-12 w-full rounded-xl border border-zinc-700 font-semibold transition active:scale-[0.98]"
      >
        Log out
      </button>
    </>
  )
}
