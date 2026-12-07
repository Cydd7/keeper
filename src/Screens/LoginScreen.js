import React, { useState } from "react";
import Header from "../Areas/Header";
import { mySvgIcons, signIn, signUp } from "../components/Utils";
import { authErrorMessage } from "../components/authErrors";
import "./LoginScreen.css";
import Footer from "../Areas/Footer";

function LoginScreen() {
  // Which request is running: null, "signIn" or "signUp".
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  // On success there is nothing to do here: App shows the notes as soon as
  // Firebase reports the signed-in user.
  function submit(action, form) {
    const email = form.elements.email.value;
    const password = form.elements.password.value;
    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError("");
    setBusy(action);
    const request = action === "signUp" ? signUp : signIn;
    request(email, password).catch((failure) => {
      setError(authErrorMessage(failure));
      setBusy(null);
    });
  }

  return (
    <div className="LoginScreen">
      <Header simple />
      <div className="Login-box">
        <h2>Welcome!</h2>
        <form
          className="Login-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit("signIn", event.currentTarget);
          }}
        >
          <div className="User-box">
            {mySvgIcons("user")}
            <input
              name="email"
              type="email"
              aria-label="Email address"
              placeholder="Email address"
              autoComplete="email"
              required
              defaultValue={"test@gmail.com"}
            />
          </div>
          <div className="User-box">
            {mySvgIcons("lock")}
            <input
              name="password"
              type="password"
              aria-label="Password"
              placeholder="Password"
              autoComplete="current-password"
              required
              defaultValue={"test@123"}
            />
          </div>
          {error && (
            <p className="Login-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="Login-box-btn"
            type="submit"
            disabled={busy !== null}
          >
            {busy === "signIn" ? "Signing in…" : "Sign In"}
          </button>
          <p className="Login-box-text">
            Not a member?{" "}
            <button
              type="button"
              className="Login-box-link"
              disabled={busy !== null}
              onClick={(event) => submit("signUp", event.currentTarget.form)}
            >
              {busy === "signUp" ? "Signing up…" : "Sign up now"}
            </button>{" "}
            {mySvgIcons("arrow")}
          </p>
        </form>
      </div>
      <Footer />
    </div>
  );
}

export default LoginScreen;
