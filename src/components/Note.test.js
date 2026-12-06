import { fireEvent, render, screen } from "@testing-library/react";
import Note from "./Note";

function renderNote(props) {
  const onOpen = jest.fn();
  const onDelete = jest.fn();
  render(
    <Note
      title="Groceries"
      content={"Milk\nEggs"}
      onOpen={onOpen}
      onDelete={onDelete}
      {...props}
    />
  );
  return { onOpen, onDelete };
}

test("opens the note from the keyboard", () => {
  const { onOpen } = renderNote();
  const card = screen.getByRole("button", { name: /Groceries/ });
  expect(card.tabIndex).toBe(0);

  fireEvent.keyDown(card, { key: "Enter" });
  fireEvent.keyDown(card, { key: " " });
  fireEvent.keyDown(card, { key: "a" });

  expect(onOpen).toHaveBeenCalledTimes(2);
});

test("deleting doesn't also open the note", () => {
  const { onOpen, onDelete } = renderNote();

  fireEvent.click(screen.getByRole("button", { name: "Delete note" }));

  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(onOpen).not.toHaveBeenCalled();
});

test("a note without a title has no empty heading", () => {
  renderNote({ title: "" });

  expect(screen.queryByRole("heading")).toBeNull();
});

test("an empty note still has a name screen readers can announce", () => {
  renderNote({ title: "", content: "" });

  expect(screen.getByRole("button", { name: "Empty note" }).tabIndex).toBe(0);
});

test("trailing blank lines are not shown", () => {
  renderNote({ content: "Milk\nEggs\n\n" });

  expect(screen.getByText(/Milk/).textContent).toBe("Milk\nEggs");
});

// The old editor could save a title as a bare line break.
test("a title that is only a line break shows no heading", () => {
  renderNote({ title: "\n" });

  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByRole("button", { name: /Milk/ })).toBeTruthy();
});

test("a blank note from the old editor is still named Empty note", () => {
  renderNote({ title: "\n", content: "\n" });

  expect(screen.getByRole("button", { name: "Empty note" }).tabIndex).toBe(0);
});
