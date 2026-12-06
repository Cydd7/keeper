import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Masonry from "masonry-layout";
import Modal from "react-modal";
import NotesArea from "./NotesArea";
import { deleteNote, restoreNote, updateNote } from "../components/Utils";

jest.mock("masonry-layout", () => jest.fn());
jest.mock("../components/Utils", () => ({
  deleteNote: jest.fn(),
  updateNote: jest.fn(),
  restoreNote: jest.fn(),
}));

// src/index.js points react-modal at the app's root element; tests use a stand-in.
Modal.setAppElement(document.createElement("div"));

const groceries = { id: "a", title: "Groceries", content: "Milk", createdTimestamp: 3 };
const bank = { id: "b", title: "Call the bank", content: "", createdTimestamp: 2 };
const trip = { id: "c", title: "Trip ideas", content: "Lisbon", createdTimestamp: 1 };

let grid;
beforeEach(() => {
  grid = { layout: jest.fn(), reloadItems: jest.fn(), destroy: jest.fn() };
  Masonry.mockImplementation(() => grid);
  updateNote.mockResolvedValue();
  deleteNote.mockResolvedValue();
  restoreNote.mockResolvedValue();
});

// Renders the notes as HomeScreen would after loading them, unless `overrides` says otherwise.
function renderNotes(notes, overrides = {}) {
  const notify = jest.fn();
  const propsFor = (list) => ({
    uid: "u1",
    notify,
    notes: list,
    query: "",
    totalCount: list.length,
    loading: false,
    loadFailed: false,
    ...overrides,
  });
  const utils = render(<NotesArea {...propsFor(notes)} />);
  const rerenderWith = (next) => utils.rerender(<NotesArea {...propsFor(next)} />);
  return { ...utils, rerenderWith, notify };
}

const card = (name) => screen.getByRole("button", { name }).closest(".Note");

test("keeps one grid layout and re-lays it out when notes change", () => {
  const { container, rerenderWith } = renderNotes([groceries, bank]);
  expect(Masonry).toHaveBeenCalledTimes(1);
  expect(Masonry.mock.calls[0][0]).toBe(container.querySelector(".grid"));
  grid.reloadItems.mockClear();
  grid.layout.mockClear();

  rerenderWith([trip, groceries, bank]);

  expect(Masonry).toHaveBeenCalledTimes(1);
  expect(grid.reloadItems).toHaveBeenCalledTimes(1);
  expect(grid.layout).toHaveBeenCalledTimes(1);
  expect(grid.reloadItems.mock.invocationCallOrder[0]).toBeLessThan(
    grid.layout.mock.invocationCallOrder[0]
  );
});

test("destroys the grid layout when unmounted", () => {
  const { unmount } = renderNotes([groceries]);

  unmount();

  expect(grid.destroy).toHaveBeenCalledTimes(1);
});

test("a card stays with its note when the notes reorder", () => {
  const { rerenderWith } = renderNotes([groceries, bank]);
  const groceriesCard = card(/Groceries/);

  rerenderWith([bank, groceries]);

  expect(card(/Groceries/)).toBe(groceriesCard);
});

// Opens `note`, shown beside another, by clicking the card named `name`. In a
// browser, clicking a card also focuses it; fireEvent.click doesn't.
function openNote(note, name) {
  const { notify } = renderNotes([note, bank]);
  const noteCard = screen.getByRole("button", { name });
  noteCard.focus();
  fireEvent.click(noteCard);
  const dialog = screen.getByRole("dialog", { name: "Edit note" });
  const field = (label) => within(dialog).getByRole("textbox", { name: label });
  const close = () => fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  return { noteCard, dialog, field, close, notify };
}

function openGroceries() {
  const opened = openNote(groceries, /Groceries/);
  return { ...opened, groceriesCard: opened.noteCard };
}

test("clicking a note opens it in the Edit note dialog", () => {
  const { field } = openGroceries();

  expect(field("Title").value).toBe("Groceries");
  expect(field("Note").value).toBe("Milk");
});

test("closing the dialog saves changes", () => {
  const { field, close } = openGroceries();

  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
  close();

  expect(updateNote).toHaveBeenCalledTimes(1);
  expect(updateNote).toHaveBeenCalledWith("u1", "a", { title: "Groceries", content: "Milk\nTea" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("closing without changes doesn't save", () => {
  const { close } = openGroceries();

  close();

  expect(updateNote).not.toHaveBeenCalled();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("Escape closes the dialog and saves", () => {
  const { dialog, field } = openGroceries();

  fireEvent.change(field("Title"), { target: { value: "Shopping" } });
  fireEvent.keyDown(dialog, { key: "Escape", code: "Escape", keyCode: 27 });

  expect(updateNote).toHaveBeenCalledWith("u1", "a", { title: "Shopping", content: "Milk" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("clicking outside the dialog closes it and saves", () => {
  const { dialog, field } = openGroceries();

  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
  fireEvent.click(dialog.closest(".EditNote-overlay"));

  expect(updateNote).toHaveBeenCalledWith("u1", "a", { title: "Groceries", content: "Milk\nTea" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("focus returns to the note after closing", () => {
  const { groceriesCard, dialog, close } = openGroceries();
  expect(dialog.contains(document.activeElement)).toBe(true);

  close();

  expect(document.activeElement).toBe(groceriesCard);
});

const deleteButton = (name) =>
  within(card(name)).getByRole("button", { name: "Delete note" });

test("deleting a note offers Undo, which restores it", () => {
  const { notify } = renderNotes([groceries, bank]);

  fireEvent.click(deleteButton(/Groceries/));

  expect(deleteNote).toHaveBeenCalledWith("u1", "a");
  expect(notify).toHaveBeenCalledTimes(1);
  const toast = notify.mock.calls[0][0];
  expect(toast).toMatchObject({ message: "Note deleted", actionLabel: "Undo" });

  toast.onAction();

  expect(restoreNote).toHaveBeenCalledWith("u1", groceries);
});

test("emptying a note and closing the dialog deletes it with Undo", () => {
  const { field, close, notify } = openGroceries();

  fireEvent.change(field("Title"), { target: { value: "" } });
  fireEvent.change(field("Note"), { target: { value: "  \n" } });
  close();

  expect(updateNote).not.toHaveBeenCalled();
  expect(deleteNote).toHaveBeenCalledWith("u1", "a");
  const toast = notify.mock.calls[0][0];
  expect(toast).toMatchObject({ message: "Empty note deleted", actionLabel: "Undo" });

  toast.onAction();

  expect(restoreNote).toHaveBeenCalledWith("u1", groceries);
});

test("a failed save is reported in a toast", async () => {
  updateNote.mockRejectedValue(new Error("offline"));
  const { field, close, notify } = openGroceries();

  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
  close();

  await waitFor(() =>
    expect(notify).toHaveBeenCalledWith({ message: "Couldn't save your note. Check your connection and try again." })
  );
});

// Firestore only rejects a write the server refuses (offline writes wait), so
// the dialog comes back with the changes for the person to keep or copy.
test("a failed save reopens the note with the changes", async () => {
  updateNote.mockRejectedValue(new Error("permission-denied"));
  const { field, close } = openGroceries();
  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });

  await act(async () => close());

  const dialog = screen.getByRole("dialog", { name: "Edit note" });
  expect(within(dialog).getByRole("textbox", { name: "Title" }).value).toBe("Groceries");
  expect(within(dialog).getByRole("textbox", { name: "Note" }).value).toBe("Milk\nTea");
});

test("closing a reopened note tries the save again", async () => {
  updateNote.mockRejectedValueOnce(new Error("permission-denied"));
  const { field, close } = openGroceries();
  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
  await act(async () => close());

  const reopened = screen.getByRole("dialog", { name: "Edit note" });
  fireEvent.click(within(reopened).getByRole("button", { name: "Close" }));

  expect(updateNote).toHaveBeenCalledTimes(2);
  expect(updateNote).toHaveBeenLastCalledWith("u1", "a", { title: "Groceries", content: "Milk\nTea" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a failed save doesn't replace a note opened since", async () => {
  let refuseSave;
  updateNote.mockReturnValue(new Promise((resolve, reject) => (refuseSave = reject)));
  const { field, close, notify } = openGroceries();
  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
  close();
  fireEvent.click(screen.getByRole("button", { name: /Call the bank/ }));

  await act(async () => refuseSave(new Error("permission-denied")));

  expect(notify).toHaveBeenCalledTimes(1);
  const dialog = screen.getByRole("dialog", { name: "Edit note" });
  expect(within(dialog).getByRole("textbox", { name: "Title" }).value).toBe("Call the bank");
});

// The old editor could save line breaks in a title: "Groceries\n\n" when Enter
// was pressed after it, or "\n" when the title was cleared.
test("an old title ending in line breaks opens on one line, and closing it untouched saves nothing", () => {
  const { field, close, notify } = openNote({ ...groceries, title: "Groceries\n\n" }, /Groceries/);

  expect(field("Title").value).toBe("Groceries");
  close();

  expect(updateNote).not.toHaveBeenCalled();
  expect(deleteNote).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

// Types `text` at `position` the way a browser does: the field's value and
// caret change first, then React hears the input event.
function typeAt(textarea, position, text) {
  const value = textarea.value.slice(0, position) + text + textarea.value.slice(position);
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(textarea, value);
  textarea.setSelectionRange(position + text.length, position + text.length);
  fireEvent.input(textarea);
}

test("typing in an old two-line title keeps the caret where the person typed", () => {
  const { field } = openNote({ ...groceries, title: "Shopping\nlist" }, /Shopping/);

  typeAt(field("Title"), "Shopping".length, "s");

  expect(field("Title").value).toBe("Shoppings list");
  expect(field("Title").selectionStart).toBe("Shoppings".length);
});

test("editing an old note saves its title on one line", () => {
  const { field, close } = openNote({ ...groceries, title: "Groceries\n\n" }, /Groceries/);

  fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
  close();

  expect(updateNote).toHaveBeenCalledWith("u1", "a", { title: "Groceries", content: "Milk\nTea" });
});

test("opening and closing an old blank note neither saves nor deletes it", () => {
  const { field, close, notify } = openNote({ ...groceries, title: "\n", content: "\n" }, "Empty note");

  expect(field("Title").value).toBe("");
  close();

  expect(updateNote).not.toHaveBeenCalled();
  expect(deleteNote).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

describe("when the page goes away with the dialog open", () => {
  // Switching to another tab or app, or locking the phone, hides the page. A
  // phone may then discard the page without firing anything else.
  function setVisibility(state) {
    Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }

  // True when closing, reloading or leaving the page would ask first.
  function leavingAsks() {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  }

  afterEach(() => {
    delete document.visibilityState;
  });

  test("hiding the page saves the open note's changes and keeps the dialog open", () => {
    const { field } = openGroceries();
    fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });

    act(() => setVisibility("hidden"));

    expect(updateNote).toHaveBeenCalledTimes(1);
    expect(updateNote).toHaveBeenCalledWith("u1", "a", { title: "Groceries", content: "Milk\nTea" });
    expect(screen.getByRole("dialog", { name: "Edit note" })).toBeTruthy();
    expect(field("Note").value).toBe("Milk\nTea");
  });

  test("closing after the page was hidden saves what changed since", () => {
    const { field, close } = openGroceries();
    fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
    act(() => setVisibility("hidden"));
    act(() => setVisibility("visible"));

    fireEvent.change(field("Note"), { target: { value: "Milk\nTea\nJam" } });
    close();

    expect(updateNote).toHaveBeenCalledTimes(2);
    expect(updateNote).toHaveBeenLastCalledWith("u1", "a", {
      title: "Groceries",
      content: "Milk\nTea\nJam",
    });
  });

  test("closing untouched after the page was hidden doesn't save again", () => {
    const { field, close } = openGroceries();
    fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
    act(() => setVisibility("hidden"));
    act(() => setVisibility("visible"));

    close();

    expect(updateNote).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("hiding the page leaves a note emptied in the dialog alone", () => {
    const { field, notify } = openGroceries();
    fireEvent.change(field("Title"), { target: { value: "" } });
    fireEvent.change(field("Note"), { target: { value: "" } });

    act(() => setVisibility("hidden"));

    expect(updateNote).not.toHaveBeenCalled();
    expect(deleteNote).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Edit note" })).toBeTruthy();
  });

  test("hiding the page with an old note open and untouched writes nothing", () => {
    const { field } = openNote({ ...groceries, title: "Groceries\n\n" }, /Groceries/);
    expect(field("Title").value).toBe("Groceries");

    act(() => setVisibility("hidden"));

    expect(updateNote).not.toHaveBeenCalled();
    expect(leavingAsks()).toBe(false);
  });

  test("leaving the page asks first only while the dialog has unsaved changes", () => {
    const { field, close } = openGroceries();
    expect(leavingAsks()).toBe(false);

    fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
    expect(leavingAsks()).toBe(true);

    act(() => setVisibility("hidden"));
    act(() => setVisibility("visible"));
    expect(leavingAsks()).toBe(false);

    fireEvent.change(field("Note"), { target: { value: "Milk\nTea\nJam" } });
    expect(leavingAsks()).toBe(true);

    close();
    expect(leavingAsks()).toBe(false);
  });

  test("a save refused while the page was hidden is reported, and Close tries again", async () => {
    updateNote.mockRejectedValueOnce(new Error("permission-denied"));
    const { field, close, notify } = openGroceries();
    fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });

    await act(async () => setVisibility("hidden"));

    expect(notify).toHaveBeenCalledWith({
      message: "Couldn't save your note. Check your connection and try again.",
    });
    expect(leavingAsks()).toBe(true);
    close();
    expect(updateNote).toHaveBeenCalledTimes(2);
    expect(updateNote).toHaveBeenLastCalledWith("u1", "a", {
      title: "Groceries",
      content: "Milk\nTea",
    });
  });

  test("Undo after emptying a note brings back the text saved when the page was hidden", async () => {
    const { field, close, notify } = openGroceries();
    fireEvent.change(field("Note"), { target: { value: "Milk\nTea" } });
    act(() => setVisibility("hidden"));
    act(() => setVisibility("visible"));

    fireEvent.change(field("Title"), { target: { value: "" } });
    fireEvent.change(field("Note"), { target: { value: "" } });
    close();
    const toast = notify.mock.calls.find(([shown]) => shown.actionLabel === "Undo")[0];
    await act(async () => toast.onAction());

    expect(restoreNote).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({ id: "a", title: "Groceries", content: "Milk\nTea" })
    );
  });
});

test("a failed delete is reported in a toast", async () => {
  deleteNote.mockRejectedValue(new Error("offline"));
  const { notify } = renderNotes([groceries, bank]);

  fireEvent.click(deleteButton(/Groceries/));

  await waitFor(() =>
    expect(notify).toHaveBeenLastCalledWith({ message: "Couldn't delete the note. Try again." })
  );
});

test("a failed undo is reported in a toast", async () => {
  restoreNote.mockRejectedValue(new Error("offline"));
  const { notify } = renderNotes([groceries, bank]);
  fireEvent.click(deleteButton(/Groceries/));

  notify.mock.calls[0][0].onAction();

  await waitFor(() =>
    expect(notify).toHaveBeenLastCalledWith({ message: "Couldn't restore the note." })
  );
});

const NO_NOTES = "Notes you add appear here.";
const LOAD_FAILED = "Couldn't load your notes. Check your connection and reload the page.";

test("shows a spinner while notes load", () => {
  renderNotes([], { loading: true });

  expect(screen.getByRole("progressbar", { name: "Loading notes" })).toBeTruthy();
  expect(screen.queryByText(NO_NOTES)).toBeNull();
});

test("tells a new user where notes will appear", () => {
  renderNotes([]);

  expect(screen.getByText(NO_NOTES)).toBeTruthy();
  expect(screen.queryByRole("progressbar")).toBeNull();
});

test("says when nothing matches the search", () => {
  renderNotes([], { query: "milk", totalCount: 2 });

  expect(screen.getByText("No notes match “milk”.")).toBeTruthy();
  expect(screen.queryByText(NO_NOTES)).toBeNull();
});

test("doesn't claim there are no notes when they failed to load", () => {
  renderNotes([], { loadFailed: true });

  expect(screen.getByText(LOAD_FAILED)).toBeTruthy();
  expect(screen.queryByText(NO_NOTES)).toBeNull();
  expect(screen.queryByRole("progressbar")).toBeNull();
});
