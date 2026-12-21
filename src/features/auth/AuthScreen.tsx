import { type FormEvent, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { authErrorMessage } from './authErrorMessage'

const MIN_PASSWORD_LENGTH = 6 // matches minimum_password_length in supabase/config.jsonc

// text-base (16px) matters: iOS Safari zooms the page when focusing smaller inputs.
const inputClass =
  'mt-2 h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-base outline-none focus:border-brand focus:ring-1 focus:ring-brand'

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)

  const isSignup = mode === 'signup'

  function switchMode() {
    setMode(isSignup ? 'login' : 'signup')
    setError('')
    setNotice('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    setPending(true)

    const { data, error } = isSignup
      ? await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        })
      : await supabase.auth.signInWithPassword({ email, password })

    setPending(false)

    if (error) {
      setError(authErrorMessage(error))
    } else if (!data.session) {
      // Sign-up worked, but this project requires the email to be confirmed first.
      setMode('login')
      setNotice(`Check ${email} for a confirmation link, then log in.`)
    }
    // Otherwise there's nothing to do: SessionProvider hears SIGNED_IN and LoginRoute redirects.
  }

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-8 px-6 py-12">
      <div>
        <p className="text-sm font-medium tracking-wide text-brand uppercase">WorkedUp</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">
          {isSignup ? 'Create account' : 'Welcome back'}
        </h1>
        <p className="mt-3 text-zinc-400">
          {isSignup ? 'Plan it. Tick it. Keep every workout.' : 'Log in to get back to your workouts.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <label className="text-sm font-medium text-zinc-300">
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>

        <div>
          <label className="text-sm font-medium text-zinc-300">
            Password
            <input
              type="password"
              name="password"
              // Tells password managers whether to fill a saved password or suggest a new one.
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
              aria-describedby={isSignup ? 'password-hint' : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </label>
          {isSignup && (
            <p id="password-hint" className="mt-2 text-sm text-zinc-400">
              At least {MIN_PASSWORD_LENGTH} characters.
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-xl bg-brand/10 px-4 py-3 text-sm text-zinc-200">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="h-12 rounded-xl bg-brand font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
        </button>
      </form>

      <p className="text-center text-zinc-400">
        {isSignup ? 'Already have an account?' : 'New here?'}
        <button
          type="button"
          onClick={switchMode}
          disabled={pending}
          className="h-11 px-2 font-semibold text-brand"
        >
          {isSignup ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </main>
  )
}
