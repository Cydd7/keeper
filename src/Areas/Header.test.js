import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

import Header from "./Header";
import { store } from "../app/store";

const notes = [
  { id: "1", title: "Groceries (weekly)", content: "Milk, eggs, bread", createdTimestamp: 1700000004 },
  { id: "2", title: "Learning", content: "C++ templates and [regex] syntax", createdTimestamp: 1700000003 },
  { id: "3", title: "Ideas?", content: "Ship v2.0 by Friday", createdTimestamp: 1700000002 },
  { id: "4", title: "Untitled", content: "", createdTimestamp: 1700000001 },
];

// Stands in for HomeScreen: Header filters `notes` into the list shown below it.
function NotesWithSearch() {
  const [visibleNotes, setVisibleNotes] = useState([]);
  return (
    <Provider store={store}>
      <Header list={notes} setNotesList={setVisibleNotes} />
      <ul>
        {visibleNotes.map((note) => (
          <li key={note.id}>{note.title}</li>
        ))}
      </ul>
    </Provider>
  );
}

function searchFor(text) {
  fireEvent.change(screen.getByPlaceholderText("Search"), {
    target: { value: text },
  });
  // The search box is debounced, so run the pending timer.
  act(() => {
    jest.runOnlyPendingTimers();
  });
}

const visibleTitles = () =>
  screen.queryAllByRole("listitem").map((item) => item.textContent);

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test.each([
  // Characters with a special meaning in regular expressions
  ["(", ["Groceries (weekly)"]],
  ["[regex]", ["Learning"]],
  ["c++", ["Learning"]],
  ["?", ["Ideas?"]],
  [".", ["Ideas?"]],
  // Plain words, matched in the title or the content, ignoring case
  ["learning", ["Learning"]],
  ["MILK", ["Groceries (weekly)"]],
])("searching for %p shows the notes that contain it", (query, expectedTitles) => {
  render(<NotesWithSearch />);
  searchFor(query);
  expect(visibleTitles()).toEqual(expectedTitles);
});

test("clearing the search shows every note again", () => {
  render(<NotesWithSearch />);
  searchFor("milk");
  searchFor("");
  expect(visibleTitles()).toEqual(["Groceries (weekly)", "Learning", "Ideas?", "Untitled"]);
});
