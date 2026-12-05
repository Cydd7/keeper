import { authErrorMessage } from "./authErrors";

const WRONG = "Wrong email or password.";
const GENERAL = "Something went wrong. Please try again.";

test.each([
  ["auth/invalid-credential", WRONG],
  ["auth/wrong-password", WRONG],
  ["auth/user-not-found", WRONG],
  ["auth/email-already-in-use", "An account with this email already exists. Sign in instead."],
  ["auth/weak-password", "Choose a password with at least 6 characters."],
  ["auth/invalid-email", "Enter a valid email address."],
  ["auth/missing-password", "Enter your password."],
  ["auth/too-many-requests", "Too many attempts. Wait a few minutes and try again."],
  ["auth/network-request-failed", "Can't reach the server. Check your connection and try again."],
  ["auth/user-disabled", "This account has been disabled."],
  ["auth/internal-error", GENERAL],
])("%s reads %p", (code, message) => {
  expect(authErrorMessage({ code })).toBe(message);
});

test("an error without a code gets the general message", () => {
  expect(authErrorMessage(new Error("boom"))).toBe(GENERAL);
  expect(authErrorMessage({ code: "toString" })).toBe(GENERAL);
});
