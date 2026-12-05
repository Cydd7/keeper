import { fireEvent, render, screen } from "@testing-library/react";
import CreateArea from "./CreateArea";
import { addNote } from "../components/Utils";

jest.mock("../components/Utils", () => ({ addNote: jest.fn() }));

beforeEach(() => {
  addNote.mockResolvedValue(undefined);
});

function type(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test("the Add button stays disabled until something is typed", () => {
  render(<CreateArea uid="u1" />);
  const add = screen.getByRole("button", { name: "Add" });
  expect(add.disabled).toBe(true);

  type("Note", "   ");
  expect(add.disabled).toBe(true);

  type("Note", "Milk");
  expect(add.disabled).toBe(false);
});

test("a title on its own is enough to add a note", () => {
  render(<CreateArea uid="u1" />);

  type("Title", "Call the bank");

  expect(screen.getByRole("button", { name: "Add" }).disabled).toBe(false);
});

test("adding a note saves it and clears the form", () => {
  render(<CreateArea uid="u1" />);
  type("Title", "Shop");
  type("Note", "Milk");

  fireEvent.click(screen.getByRole("button", { name: "Add" }));

  expect(addNote).toHaveBeenCalledWith("u1", { title: "Shop", content: "Milk" });
  expect(screen.getByLabelText("Title").value).toBe("");
  expect(screen.getByLabelText("Note").value).toBe("");
});
