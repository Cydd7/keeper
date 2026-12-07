import { useState } from "react";
import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

import Header from "./Header";
import { store } from "../app/store";
import { filterNotes } from "../components/filterNotes";

const notes = [
  { id: "1", title: "Groceries (weekly)", content: "Milk, eggs, bread", createdTimestamp: 1700000004 },
  { id: "2", title: "Learning", content: "C++ templates and [regex] syntax", createdTimestamp: 1700000003 },
  { id: "3", title: "Ideas?", content: "Ship v2.0 by Friday", createdTimestamp: 1700000002 },
  { id: "4", title: "Untitled", content: "", createdTimestamp: 1700000001 },
];

// Stands in for HomeScreen: Header reports the search, and the list below shows the matches.
function NotesWithSearch() {
  const [query, setQuery] = useState("");
  return (
    <Provider store={store}>
      <Header onSearch={setQuery} />
      <ul>
        {filterNotes(notes, query).map((note) => (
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
  jest.restoreAllMocks();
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

test("the search box is labelled for screen readers", () => {
  render(<NotesWithSearch />);

  expect(screen.getByRole("search").contains(screen.getByRole("searchbox", { name: "Search notes" }))).toBe(true);
});

test("the sign-out button is labelled for screen readers", () => {
  // Phones get an icon-only button, so its name mustn't depend on the screen width.
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  const width = window.innerWidth;
  window.innerWidth = 400;
  try {
    render(<NotesWithSearch />);
  } finally {
    window.innerWidth = width;
  }

  const signOut = screen.getByRole("button", { name: "Sign Out" });
  expect(signOut.querySelector(".Header-logout-icon").getAttribute("aria-hidden")).toBe("true");
  expect(consoleError).not.toHaveBeenCalled();
});

test("the sign-out button reads Sign Out", () => {
  render(<NotesWithSearch />);

  expect(screen.getByRole("button", { name: "Sign Out" }).textContent).toBe("Sign Out");
});

describe("the search box's clear button", () => {
  const searchBox = () => screen.getByRole("searchbox");
  // The stylesheet shows the clear button for this class.
  const shownForPointer = () => searchBox().classList.contains("Header-search-input-mouse-over");

  // A pointer coming over the box ("over") or leaving it ("out"), as the browser
  // reports it. jsdom's events carry no pointer type, so it is added here.
  function pointer(direction, pointerType) {
    const event = direction === "over" ? createEvent.pointerOver(searchBox()) : createEvent.pointerOut(searchBox());
    Object.defineProperty(event, "pointerType", { value: pointerType });
    fireEvent(searchBox(), event);
  }

  test("shows while a mouse pointer is over the box", () => {
    render(<NotesWithSearch />);
    expect(shownForPointer()).toBe(false);

    pointer("over", "mouse");
    expect(shownForPointer()).toBe(true);

    pointer("out", "mouse");
    expect(shownForPointer()).toBe(false);
  });

  test("does not show for a finger on the box, whose tap would press it", () => {
    render(<NotesWithSearch />);

    pointer("over", "touch");

    expect(shownForPointer()).toBe(false);
  });

  test("stays for a resting mouse pointer when a finger lifts off the box", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");

    pointer("over", "touch");
    pointer("out", "touch");

    expect(shownForPointer()).toBe(true);
  });
});
