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

  // A pointer coming over the box ("over"), leaving it ("out"), pressing it
  // ("down") or moving on it ("move"), as the browser reports it. jsdom's events
  // carry no pointer type, so it is added here.
  const createPointerEvent = {
    over: createEvent.pointerOver,
    out: createEvent.pointerOut,
    down: createEvent.pointerDown,
    move: createEvent.pointerMove,
  };
  function pointer(action, pointerType) {
    const event = createPointerEvent[action](searchBox());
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

  test("does not show for a pen over the box", () => {
    render(<NotesWithSearch />);

    pointer("over", "pen");

    expect(shownForPointer()).toBe(false);
  });

  test("does not show for a pen moving on the box", () => {
    render(<NotesWithSearch />);

    pointer("over", "pen");
    pointer("move", "pen");

    expect(shownForPointer()).toBe(false);
  });

  test("stays for a resting mouse pointer when a pen passes over the box", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");

    pointer("over", "pen");
    pointer("out", "pen");

    expect(shownForPointer()).toBe(true);
  });

  // On a tablet or a touch-screen laptop, the mouse pointer can be left resting
  // on the box while the person carries on with a finger or a pen. A finger's
  // tap must not land on a clear button the person cannot see. jsdom does not
  // aim taps, so these tests check only that the button goes; where the tap
  // lands was checked in Chromium.
  test("goes when a finger presses the box, though a mouse pointer rests on it", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");

    pointer("over", "touch");
    pointer("down", "touch");

    expect(shownForPointer()).toBe(false);
  });

  test("goes when a pen presses the box, though a mouse pointer rests on it", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");

    pointer("down", "pen");

    expect(shownForPointer()).toBe(false);
  });

  test("comes back when the resting mouse pointer moves on the box again", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");
    pointer("down", "touch");

    pointer("move", "mouse");

    expect(shownForPointer()).toBe(true);
  });

  test("does not come back for a finger moving on the box", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");
    pointer("down", "touch");

    pointer("move", "touch");

    expect(shownForPointer()).toBe(false);
  });

  test("stays while the mouse presses the box, so a click can reach the button", () => {
    render(<NotesWithSearch />);
    pointer("over", "mouse");

    pointer("down", "mouse");

    expect(shownForPointer()).toBe(true);
  });
});
