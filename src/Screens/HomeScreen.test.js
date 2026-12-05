import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import HomeScreen from "./HomeScreen";
import { store } from "../app/store";
import { login } from "../features/userSlice";
import { subscribeToNotes } from "../components/Utils";

jest.mock("../components/Utils", () => ({
  subscribeToNotes: jest.fn(),
  addNote: jest.fn(),
  updateNote: jest.fn(),
  deleteNote: jest.fn(),
  restoreNote: jest.fn(),
}));

// The grid layout measures real elements, which jsdom doesn't lay out.
jest.mock("masonry-layout", () =>
  function FakeMasonry() {
    return { layout() {}, reloadItems() {}, destroy() {} };
  }
);

// react-modal looks up the #root element, as it does in public/index.html.
function renderHomeScreen() {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  return render(
    <Provider store={store}>
      <HomeScreen />
    </Provider>,
    { container: root }
  );
}

beforeEach(() => {
  store.dispatch(login({ uid: "u1", email: "me@example.com" }));
});

test("subscribes to the signed-in user's notes and unsubscribes on unmount", () => {
  const unsubscribe = jest.fn();
  subscribeToNotes.mockReturnValue(unsubscribe);

  const { unmount } = renderHomeScreen();

  expect(subscribeToNotes).toHaveBeenCalledTimes(1);
  expect(subscribeToNotes.mock.calls[0][0]).toBe("u1");
  expect(unsubscribe).not.toHaveBeenCalled();

  unmount();

  expect(unsubscribe).toHaveBeenCalledTimes(1);
});
