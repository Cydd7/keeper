import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./app/store";

// Firebase reports a signed-in user straight away.
jest.mock("firebase/auth", () => ({
  getAuth: () => ({}),
  onAuthStateChanged: (auth, callback) => {
    callback({ uid: "u1", email: "me@example.com" });
    return () => {};
  },
  signOut: () => Promise.resolve(),
}));

jest.mock("./components/Utils", () => ({
  subscribeToNotes: () => () => {},
  addNote: () => Promise.resolve(),
  updateNote: () => Promise.resolve(),
  deleteNote: () => Promise.resolve(),
  restoreNote: () => Promise.resolve(),
  signIn: () => Promise.resolve(),
  signUp: () => Promise.resolve(),
  mySvgIcons: () => null,
}));

// The grid layout measures real elements, which jsdom doesn't lay out.
jest.mock("masonry-layout", () =>
  function FakeMasonry() {
    return { layout() {}, reloadItems() {}, destroy() {} };
  }
);

afterEach(() => {
  window.history.pushState({}, "", "/");
});

test("unknown addresses go to the notes page", () => {
  window.history.pushState({}, "", "/no-such-page");

  render(
    <Provider store={store}>
      <App />
    </Provider>
  );

  expect(window.location.pathname).toBe("/");
  expect(screen.getByRole("textbox", { name: "Title" })).toBeTruthy();
});
