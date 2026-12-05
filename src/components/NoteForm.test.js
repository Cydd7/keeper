import { fireEvent, render, screen } from "@testing-library/react";
import NoteForm from "./NoteForm";

function renderForm(props) {
  const onChange = jest.fn();
  const onSubmit = jest.fn();
  const utils = render(
    <NoteForm
      title=""
      content=""
      submitLabel="Add"
      onChange={onChange}
      onSubmit={onSubmit}
      {...props}
    />
  );
  return { ...utils, onChange, onSubmit };
}

test("shows saved text exactly, without turning it into HTML", () => {
  const text = '<img src="x" onerror="window.__pwned = true"> and <br>';

  const { container } = renderForm({ content: text, submitLabel: "Close" });

  expect(screen.getByLabelText("Note").value).toBe(text);
  expect(container.querySelector("img")).toBeNull();
});

test("pressing Enter in the title moves to the note instead of adding a line", () => {
  renderForm({ title: "Shopping" });
  const title = screen.getByLabelText("Title");
  title.focus();

  const defaultAllowed = fireEvent.keyDown(title, { key: "Enter" });

  expect(defaultAllowed).toBe(false);
  expect(document.activeElement).toBe(screen.getByLabelText("Note"));
});

test("line breaks pasted into the title become spaces", () => {
  const { onChange } = renderForm({ content: "Milk" });

  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: "Weekly\nshop" },
  });

  expect(onChange).toHaveBeenCalledWith({ title: "Weekly shop", content: "Milk" });
});
