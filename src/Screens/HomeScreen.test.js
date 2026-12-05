import { fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import HomeScreen from "./HomeScreen";
import { store } from "../app/store";
import { login } from "../features/userSlice";
import { deleteNote, restoreNote, subscribeToNotes } from "../components/Utils";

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

const groceries = { id: "a", title: "Groceries", content: "Milk", createdTimestamp: 2 };
const bank = { id: "b", title: "Call the bank", content: "", createdTimestamp: 1 };

function serveNotes(notes) {
  subscribeToNotes.mockImplementation((uid, onNotes) => {
    onNotes(notes);
    return () => {};
  });
}

test("a second delete replaces the first Undo", () => {
  serveNotes([groceries, bank]);
  deleteNote.mockResolvedValue();
  restoreNote.mockResolvedValue();
  renderHomeScreen();
  const deleteButton = (name) =>
    within(screen.getByRole("button", { name }).closest(".Note")).getByRole("button", {
      name: "Delete note",
    });

  fireEvent.click(deleteButton(/Groceries/));
  fireEvent.click(deleteButton(/Call the bank/));

  const undoButtons = screen.getAllByRole("button", { name: "Undo" });
  expect(undoButtons).toHaveLength(1);
  fireEvent.click(undoButtons[0]);

  expect(restoreNote).toHaveBeenCalledTimes(1);
  expect(restoreNote).toHaveBeenCalledWith("u1", bank);
  expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
});

test("a failed load is reported in a toast", () => {
  subscribeToNotes.mockImplementation((uid, onNotes, onError) => {
    onError(new Error("permission-denied"));
    return () => {};
  });

  renderHomeScreen();

  expect(screen.getByRole("status").textContent).toContain(
    "Couldn't load your notes. Check your connection and reload the page."
  );
});
