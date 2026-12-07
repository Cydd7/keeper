import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import LoginScreen from "./LoginScreen";
import { store } from "../app/store";
import { signIn, signUp } from "../components/Utils";

jest.mock("../components/Utils", () => ({
  signIn: jest.fn(),
  signUp: jest.fn(),
  mySvgIcons: () => null,
}));

afterEach(() => {
  jest.restoreAllMocks();
});

function renderLogin() {
  render(
    <Provider store={store}>
      <LoginScreen />
    </Provider>
  );
}

function fillIn(email, password) {
  fireEvent.change(screen.getByRole("textbox", { name: "Email address" }), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
}

const button = (name) => screen.getByRole("button", { name });

test("shows a friendly message instead of an alert when sign-in fails", async () => {
  const alert = jest.spyOn(window, "alert").mockImplementation(() => {});
  signIn.mockRejectedValue({ code: "auth/invalid-credential" });
  renderLogin();
  fillIn("me@example.com", "not-it");

  fireEvent.click(button("Sign In"));

  expect((await screen.findByRole("alert")).textContent).toBe("Wrong email or password.");
  expect(signIn).toHaveBeenCalledWith("me@example.com", "not-it");
  expect(alert).not.toHaveBeenCalled();
});

test("disables the buttons and shows progress while signing in", async () => {
  let fail;
  signIn.mockReturnValue(new Promise((resolve, reject) => (fail = reject)));
  renderLogin();
  fillIn("me@example.com", "hunter22");

  fireEvent.click(button("Sign In"));

  expect(button("Signing in…").disabled).toBe(true);
  expect(button("Sign up now").disabled).toBe(true);

  await act(async () => fail({ code: "auth/network-request-failed" }));

  expect(button("Sign In").disabled).toBe(false);
  expect(button("Sign up now").disabled).toBe(false);
  expect(screen.getByRole("alert").textContent).toBe(
    "Can't reach the server. Check your connection and try again."
  );
});

test("'Sign up now' is a button that creates the account", () => {
  signUp.mockReturnValue(new Promise(() => {}));
  renderLogin();
  fillIn("new@example.com", "secret1");

  fireEvent.click(button("Sign up now"));

  expect(signUp).toHaveBeenCalledWith("new@example.com", "secret1");
  expect(signIn).not.toHaveBeenCalled();
  expect(button("Signing up…").disabled).toBe(true);
  expect(button("Sign In").disabled).toBe(true);
});

test("asks for both fields before contacting Firebase", () => {
  renderLogin();
  fillIn("me@example.com", "");

  fireEvent.click(button("Sign In"));

  expect(screen.getByRole("alert").textContent).toBe("Enter your email and password.");
  expect(signIn).not.toHaveBeenCalled();
});

test("the fields are labelled for screen readers and password managers", () => {
  renderLogin();

  expect(screen.getByRole("textbox", { name: "Email address" }).getAttribute("autocomplete")).toBe("email");
  expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe("current-password");
});
