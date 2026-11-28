/**
 * Turns a Supabase Auth error into a sentence for the person at the form:
 * what went wrong and what to do next. Never echoes raw server text.
 * Codes: https://supabase.com/docs/guides/auth/debugging/error-codes
 */
export function authErrorMessage(error: { code?: string; status?: number; message?: string } | null | undefined): string {
  switch (error?.code) {
    case "invalid_credentials":
      return "The email or password is incorrect. Check them and try again.";
    case "email_not_confirmed":
      return "Confirm your email address first: open the link we sent you, then sign in.";
    case "user_already_exists":
    case "email_exists":
      return "There is already an account with this email. Sign in instead, or reset your password.";
    case "weak_password":
      return "Choose a stronger password: longer, and not a common word.";
    case "same_password":
      return "Your new password must be different from the old one.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a few minutes, then try again.";
    case "signup_disabled":
      return "New accounts cannot be created at the moment.";
    case "session_not_found":
    case "session_expired":
    case "refresh_token_not_found":
      return "Your session has expired. Request a new link and try again.";
  }
  if (error?.status === 429) return "Too many attempts. Wait a few minutes, then try again.";
  return "Something went wrong on our side. Try again in a moment.";
}
