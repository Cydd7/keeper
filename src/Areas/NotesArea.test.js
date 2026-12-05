import { render, screen } from "@testing-library/react";
import Masonry from "masonry-layout";
import NotesArea from "./NotesArea";

jest.mock("masonry-layout", () => jest.fn());
jest.mock("../components/Utils", () => ({
  deleteNote: jest.fn(),
  updateNote: jest.fn(),
  restoreNote: jest.fn(),
}));

const groceries = { id: "a", title: "Groceries", content: "Milk", createdTimestamp: 3 };
const bank = { id: "b", title: "Call the bank", content: "", createdTimestamp: 2 };
const trip = { id: "c", title: "Trip ideas", content: "Lisbon", createdTimestamp: 1 };

let grid;
beforeEach(() => {
  grid = { layout: jest.fn(), reloadItems: jest.fn(), destroy: jest.fn() };
  Masonry.mockImplementation(() => grid);
});

// react-modal looks up the #root element, as it does in public/index.html.
function renderNotes(notes) {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  const props = { uid: "u1", editNote: { title: "", content: "" }, setEditNote: jest.fn() };
  const utils = render(<NotesArea {...props} notes={notes} />, { container: root });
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
