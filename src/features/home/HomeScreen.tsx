import { supabase } from '../../lib/supabase'

export function HomeScreen({ email }: { email?: string }) {
  function handleLogOut() {
    // 'local' logs out this device only (the default is every device). It clears the stored
    // session before calling the server, so it works offline too.
    void supabase.auth.signOut({ scope: 'local' })
  }

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-8 px-6 py-12">
      <div>
        <p className="text-sm font-medium tracking-wide text-brand uppercase">WorkedUp</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">You're in</h1>
        <p className="mt-3 break-words text-zinc-400">
          Logged in as <span className="text-zinc-100">{email}</span>
        </p>
      </div>

      <button
        type="button"
        onClick={handleLogOut}
        className="h-12 rounded-xl border border-zinc-700 font-semibold transition active:scale-[0.98]"
      >
        Log out
      </button>
    </main>
  )
}
