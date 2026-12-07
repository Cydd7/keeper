const WRONG_CREDENTIALS = "Wrong email or password.";

const MESSAGES = new Map([
  ["auth/invalid-credential", WRONG_CREDENTIALS],
  ["auth/wrong-password", WRONG_CREDENTIALS],
  ["auth/user-not-found", WRONG_CREDENTIALS],
  ["auth/email-already-in-use", "An account with this email already exists. Sign in instead."],
  ["auth/weak-password", "Choose a password with at least 6 characters."],
  ["auth/invalid-email", "Enter a valid email address."],
  ["auth/missing-password", "Enter your password."],
  ["auth/too-many-requests", "Too many attempts. Wait a few minutes and try again."],
  ["auth/network-request-failed", "Can't reach the server. Check your connection and try again."],
  ["auth/user-disabled", "This account has been disabled."],
]);

// Turns a Firebase Auth error into a sentence for the sign-in screen.
export function authErrorMessage(error) {
  return MESSAGES.get(error?.code) ?? "Something went wrong. Please try again.";
}
