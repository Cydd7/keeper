import { act, fireEvent, render, screen } from "@testing-library/react";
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

describe("when a field's width changes", () => {
  // jsdom has no layout and no ResizeObserver. These stand in for fields whose
  // text takes 3 lines (70px) at 568px wide and 6 lines (138px) at 311px, as a
  // long note does when a phone turns upright or a window narrows.
  let layout;

  beforeEach(() => {
    layout = { width: 568, observers: [] };
    jest
      .spyOn(HTMLTextAreaElement.prototype, "clientWidth", "get")
      .mockImplementation(() => layout.width);
    jest
      .spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get")
      .mockImplementation(() => (layout.width < 400 ? 138 : 70));
    jest.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback();
      return 1;
    });
    window.ResizeObserver = class {
      constructor(callback) {
        layout.observers.push(callback);
      }
      observe() {}
      disconnect() {}
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete window.ResizeObserver;
  });

  function resizeTo(width) {
    layout.width = width;
    act(() => layout.observers.forEach((callback) => callback([])));
  }

  test("both fields fit their text again, so no lines are hidden", () => {
    renderForm({ title: "A long title", content: "A long paragraph" });
    expect(screen.getByLabelText("Note").style.height).toBe("70px");

    resizeTo(311);

    expect(screen.getByLabelText("Title").style.height).toBe("138px");
    expect(screen.getByLabelText("Note").style.height).toBe("138px");
  });

  test("a change that keeps the width leaves the height alone", () => {
    renderForm({ content: "A long paragraph" });
    const note = screen.getByLabelText("Note");
    note.style.height = "90px"; // a needless fit would set it back to 70px

    resizeTo(568);

    expect(note.style.height).toBe("90px");
  });
});

describe("when the dialog or the page around the form is scrolled", () => {
  // jsdom has no layout. A browser asked for a field's height while the field
  // is collapsed finds its scrollers have nothing left to scroll, and puts
  // them back at the top. This stands in for that.
  let scrollers;

  beforeEach(() => {
    scrollers = [];
    jest
      .spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get")
      .mockImplementation(function measure() {
        if (this.style.height === "auto") {
          scrollers.forEach((scroller) => {
            scroller.scrollTop = 0;
          });
        }
        return 70;
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    document.documentElement.scrollTop = 0;
  });

  test("typing leaves a scrolled dialog where it is", () => {
    const dialog = document.body.appendChild(document.createElement("div"));
    scrollers.push(dialog);
    const props = { title: "", submitLabel: "Close", onChange() {}, onSubmit() {} };
    const { rerender } = render(<NoteForm {...props} content="A long note" />, {
      container: dialog,
    });
    dialog.scrollTop = 500;

    rerender(<NoteForm {...props} content="A long note!" />);

    expect(dialog.scrollTop).toBe(500);
    dialog.remove();
  });

  test("typing leaves a scrolled page where it is", () => {
    scrollers.push(document.documentElement);
    const { rerender, onChange, onSubmit } = renderForm({ content: "A long draft" });
    document.documentElement.scrollTop = 700;

    rerender(
      <NoteForm
        title=""
        content="A long draft!"
        submitLabel="Add"
        onChange={onChange}
        onSubmit={onSubmit}
      />
    );

    expect(document.documentElement.scrollTop).toBe(700);
  });
});

describe("when a Windows contrast theme is turned on or off", () => {
  // Contrast themes give the fields 4px more room under the last line
  // (NoteForm.css). jsdom has no layout and no media queries; these stand in
  // for fields whose text needs 70px normally and 74px in a contrast theme.
  let theme;

  beforeEach(() => {
    theme = { forced: false, listeners: [] };
    jest
      .spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get")
      .mockImplementation(() => (theme.forced ? 74 : 70));
    window.matchMedia = (media) => ({
      media,
      get matches() {
        return theme.forced;
      },
      addEventListener: (type, listener) => theme.listeners.push(listener),
      removeEventListener: (type, listener) => {
        theme.listeners = theme.listeners.filter((other) => other !== listener);
      },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete window.matchMedia;
  });

  function switchTheme(forced) {
    theme.forced = forced;
    act(() => theme.listeners.forEach((listener) => listener({ matches: forced })));
  }

  test("both fields fit their text again", () => {
    renderForm({ title: "Packing", content: "Socks" });
    expect(screen.getByLabelText("Note").style.height).toBe("70px");

    switchTheme(true);

    expect(screen.getByLabelText("Title").style.height).toBe("74px");
    expect(screen.getByLabelText("Note").style.height).toBe("74px");

    switchTheme(false);

    expect(screen.getByLabelText("Title").style.height).toBe("70px");
    expect(screen.getByLabelText("Note").style.height).toBe("70px");
  });

  test("the form stops listening when it closes", () => {
    const { unmount } = renderForm({ content: "Socks" });
    expect(theme.listeners).toHaveLength(2);

    unmount();

    expect(theme.listeners).toHaveLength(0);
  });
});
