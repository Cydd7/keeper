import { fireEvent, render, screen, within } from "@testing-library/react";
import Masonry from "masonry-layout";
import Modal from "react-modal";
import NotesArea from "./NotesArea";
import { deleteNote, updateNote } from "../components/Utils";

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
});

function renderNotes(notes) {
  const props = { uid: "u1", notify: jest.fn() };
  const utils = render(<NotesArea {...props} notes={notes} />);
  const rerenderWith = (next) => utils.rerender(<NotesArea {...props} notes={next} />);
  return { ...utils, rerenderWith };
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

// In a browser, clicking a card also focuses it; fireEvent.click doesn't.
function openGroceries() {
  renderNotes([groceries, bank]);
  const groceriesCard = screen.getByRole("button", { name: /Groceries/ });
  groceriesCard.focus();
  fireEvent.click(groceriesCard);
  const dialog = screen.getByRole("dialog", { name: "Edit note" });
  const field = (name) => within(dialog).getByRole("textbox", { name });
  const close = () => fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  return { groceriesCard, dialog, field, close };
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

test("focus returns to the note after closing", () => {
  const { groceriesCard, dialog, close } = openGroceries();
  expect(dialog.contains(document.activeElement)).toBe(true);

  close();

  expect(document.activeElement).toBe(groceriesCard);
});
