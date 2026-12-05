import { act, fireEvent, render, screen, within } from "@testing-library/react";
import Modal from "react-modal";
import { Provider } from "react-redux";
import HomeScreen from "./HomeScreen";
import { store } from "../app/store";
import { login } from "../features/userSlice";
import { deleteNote, restoreNote, subscribeToNotes, updateNote } from "../components/Utils";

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

// The app renders into #root, as in public/index.html, and src/index.js tells
// react-modal to hide it from screen readers while a dialog is open.
function renderHomeScreen() {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  Modal.setAppElement(root);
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

afterEach(() => {
  jest.useRealTimers();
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

test("signing out with a toast showing takes the toast and its timer away", () => {
  jest.useFakeTimers();
  serveNotes([groceries, bank]);
  deleteNote.mockResolvedValue();
  const { unmount } = renderHomeScreen();
  fireEvent.click(
    within(screen.getByRole("button", { name: /Groceries/ }).closest(".Note")).getByRole(
      "button",
      { name: "Delete note" }
    )
  );
  expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy();

  unmount();

  expect(screen.queryByRole("status")).toBeNull();
  expect(jest.getTimerCount()).toBe(0);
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
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.queryByText("Notes you add appear here.")).toBeNull();
});

test("shows a spinner until the notes arrive", () => {
  let deliver;
  subscribeToNotes.mockImplementation((uid, onNotes) => {
    deliver = onNotes;
    return () => {};
  });
  renderHomeScreen();
  expect(screen.getByRole("progressbar", { name: "Loading notes" })).toBeTruthy();

  act(() => deliver([groceries]));

  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.getByRole("button", { name: /Groceries/ })).toBeTruthy();
});

test("searching shows only the matching notes", () => {
  jest.useFakeTimers();
  serveNotes([groceries, bank]);
  renderHomeScreen();

  fireEvent.change(screen.getByRole("searchbox", { name: "Search notes" }), {
    target: { value: "BANK" },
  });
  act(() => jest.advanceTimersByTime(300));

  expect(screen.queryByRole("button", { name: /Groceries/ })).toBeNull();
  expect(screen.getByRole("button", { name: /Call the bank/ })).toBeTruthy();
});

test("a failed save is announced over the reopened note", async () => {
  serveNotes([groceries, bank]);
  updateNote.mockRejectedValue(new Error("permission-denied"));
  renderHomeScreen();
  fireEvent.click(screen.getByRole("button", { name: /Groceries/ }));
  const dialog = screen.getByRole("dialog", { name: "Edit note" });
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Note" }), {
    target: { value: "Milk\nTea" },
  });

  await act(async () => {
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  });

  expect(screen.getByRole("dialog", { name: "Edit note" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain(
    "Couldn't save your note. Check your connection and try again."
  );
});
