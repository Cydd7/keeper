import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import CreateArea from "./CreateArea";
import { addNote } from "../components/Utils";

jest.mock("../components/Utils", () => ({ addNote: jest.fn() }));

beforeEach(() => {
  addNote.mockResolvedValue(undefined);
});

function renderCreateArea() {
  const notify = jest.fn();
  render(<CreateArea uid="u1" notify={notify} />);
  return { notify };
}

function type(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test("the Add button stays disabled until something is typed", () => {
  renderCreateArea();
  const add = screen.getByRole("button", { name: "Add" });
  expect(add.disabled).toBe(true);

  type("Note", "   ");
  expect(add.disabled).toBe(true);

  type("Note", "Milk");
  expect(add.disabled).toBe(false);
});

test("a title on its own is enough to add a note", () => {
  renderCreateArea();

  type("Title", "Call the bank");

  expect(screen.getByRole("button", { name: "Add" }).disabled).toBe(false);
});

test("adding a note saves it and clears the form", () => {
  renderCreateArea();
  type("Title", "Shop");
  type("Note", "Milk");

  fireEvent.click(screen.getByRole("button", { name: "Add" }));

  expect(addNote).toHaveBeenCalledWith("u1", { title: "Shop", content: "Milk" });
  expect(screen.getByLabelText("Title").value).toBe("");
  expect(screen.getByLabelText("Note").value).toBe("");
});

test("a failed save is reported in a toast", async () => {
  addNote.mockRejectedValue(new Error("offline"));
  const { notify } = renderCreateArea();
  type("Note", "Milk");

  fireEvent.click(screen.getByRole("button", { name: "Add" }));

  await waitFor(() =>
    expect(notify).toHaveBeenCalledWith({ message: "Couldn't save your note. Check your connection and try again." })
  );
});

// Firestore only rejects a write the server refuses (offline writes wait), so
// the note is put back for the person to keep or copy.
test("a failed save puts the note back in the form", async () => {
  addNote.mockRejectedValue(new Error("permission-denied"));
  renderCreateArea();
  type("Title", "Dentist");
  type("Note", "Tuesday 3pm");

  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  });

  expect(screen.getByLabelText("Title").value).toBe("Dentist");
  expect(screen.getByLabelText("Note").value).toBe("Tuesday 3pm");
});

test("a failed save doesn't replace a note typed since", async () => {
  let refuseSave;
  addNote.mockReturnValue(new Promise((resolve, reject) => (refuseSave = reject)));
  const { notify } = renderCreateArea();
  type("Note", "Milk");
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  type("Note", "Eggs");

  await act(async () => refuseSave(new Error("permission-denied")));

  expect(notify).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("Note").value).toBe("Eggs");
});
