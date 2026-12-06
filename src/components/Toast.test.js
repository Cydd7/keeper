import { act, fireEvent, render, screen } from "@testing-library/react";
import Toast from "./Toast";

const noteDeleted = (id, onAction = jest.fn()) => ({
  id,
  message: "Note deleted",
  actionLabel: "Undo",
  onAction,
});

afterEach(() => {
  jest.useRealTimers();
});

test("shows the message and runs the action once", () => {
  const onAction = jest.fn();
  const onDismiss = jest.fn();
  render(<Toast toast={noteDeleted(1, onAction)} onDismiss={onDismiss} />);

  expect(screen.getByRole("status").textContent).toContain("Note deleted");
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));

  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

test("the status region is there before any message, so screen readers announce it", () => {
  render(<Toast toast={null} onDismiss={jest.fn()} />);

  expect(screen.getByRole("status").textContent).toBe("");
});

test("disappears after six seconds", () => {
  jest.useFakeTimers();
  const onDismiss = jest.fn();
  render(<Toast toast={noteDeleted(1)} onDismiss={onDismiss} />);

  act(() => jest.advanceTimersByTime(5999));
  expect(onDismiss).not.toHaveBeenCalled();

  act(() => jest.advanceTimersByTime(1));
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

test("a new toast gets its own six seconds", () => {
  jest.useFakeTimers();
  const onDismiss = jest.fn();
  const { rerender } = render(<Toast toast={noteDeleted(1)} onDismiss={onDismiss} />);
  act(() => jest.advanceTimersByTime(4000));

  rerender(<Toast toast={noteDeleted(2)} onDismiss={onDismiss} />);
  act(() => jest.advanceTimersByTime(4000));
  expect(onDismiss).not.toHaveBeenCalled();

  act(() => jest.advanceTimersByTime(2000));
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

test("the toast timer is cleared on unmount", () => {
  jest.useFakeTimers();
  const onDismiss = jest.fn();
  const { unmount } = render(<Toast toast={noteDeleted(1)} onDismiss={onDismiss} />);

  unmount();
  act(() => jest.advanceTimersByTime(6000));

  expect(onDismiss).not.toHaveBeenCalled();
});
