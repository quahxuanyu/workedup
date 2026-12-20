import { type AuthError, isAuthRetryableFetchError } from '@supabase/supabase-js'

/** Turn a Supabase auth error into something worth showing a user. */
export function authErrorMessage(error: AuthError): string {
  // No response from the server: offline, or Supabase is down.
  if (isAuthRetryableFetchError(error)) {
    return "Can't reach the server. Check your connection and try again."
  }

  // Match on `code`, not `message`: Supabase may reword messages, but codes are stable.
  switch (error.code) {
    case 'invalid_credentials':
      // Deliberately vague, so it doesn't reveal which emails have accounts.
      return 'Wrong email or password.'
    case 'user_already_exists':
    case 'email_exists':
      return 'That email already has an account. Try logging in instead.'
    case 'email_not_confirmed':
      return 'Confirm your email first. Check your inbox for the link.'
    case 'weak_password':
      return 'That password is too weak. Try a longer one.'
    case 'email_address_invalid':
    case 'validation_failed':
      return "That email address doesn't look right."
    case 'signup_disabled':
      return 'New sign-ups are closed right now.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many attempts. Wait a few minutes and try again.'
    default:
      return 'Something went wrong. Please try again.'
  }
}
