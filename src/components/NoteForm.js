import React, { useEffect, useLayoutEffect, useRef } from "react";
import "./NoteForm.css";

// Sizes a textarea to its text and returns the width it was measured at.
function fitToText(textarea) {
  // Measuring collapses the field for a moment. A scrolled dialog or page then
  // has nothing left to scroll and would jump to the top, so whatever is
  // scrolled goes back to where it was.
  const scrolled = [];
  for (let el = textarea.parentElement; el; el = el.parentElement) {
    if (el.scrollTop) scrolled.push([el, el.scrollTop]);
  }
  textarea.style.height = "auto";
  const width = textarea.clientWidth;
  textarea.style.height = `${textarea.scrollHeight}px`;
  scrolled.forEach(([el, top]) => {
    el.scrollTop = top;
  });
  return width;
}

// Grows a textarea to fit its text, so a note never scrolls inside the form.
function useAutosize(ref, value) {
  const fittedWidth = useRef(0);

  useLayoutEffect(() => {
    fittedWidth.current = fitToText(ref.current);
  }, [ref, value]);

  // A narrower field wraps the same text onto more lines, so the field fits
  // again whenever its width changes: a turned phone, a resized window, a zoom.
  // Fitting in the next frame, not in the callback, avoids a resize loop.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;
    const textarea = ref.current;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (textarea.clientWidth !== fittedWidth.current) {
          fittedWidth.current = fitToText(textarea);
        }
      });
    });
    observer.observe(textarea);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref]);

  // Windows contrast themes give the fields more room under the last line
  // (NoteForm.css), so they fit again when such a theme is turned on or off.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const contrastTheme = window.matchMedia("(forced-colors: active)");
    const refit = () => {
      fittedWidth.current = fitToText(ref.current);
    };
    contrastTheme.addEventListener("change", refit);
    return () => contrastTheme.removeEventListener("change", refit);
  }, [ref]);
}

// The title and body fields used to add a note and to edit one. Plain textareas
// keep notes as plain text: nothing a note contains is ever treated as HTML.
function NoteForm({
  title,
  content,
  onChange,
  onSubmit,
  submitLabel,
  submitDisabled = false,
  className = "",
}) {
  const titleRef = useRef(null);
  const contentRef = useRef(null);
  useAutosize(titleRef, title);
  useAutosize(contentRef, content);

  function handleTitleKeyDown(event) {
    // Titles are one paragraph: Enter moves on to the body instead.
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      contentRef.current.focus();
    }
  }

  return (
    <div className={`Note-form ${className}`.trim()}>
      <textarea
        ref={titleRef}
        className="Note-form-title"
        aria-label="Title"
        placeholder="Title"
        rows={1}
        value={title}
        onChange={(event) =>
          onChange({ title: event.target.value.replace(/\r?\n/g, " "), content })
        }
        onKeyDown={handleTitleKeyDown}
      />
      <textarea
        ref={contentRef}
        className="Note-form-content"
        aria-label="Note"
        placeholder="Take a note..."
        rows={1}
        value={content}
        onChange={(event) => onChange({ title, content: event.target.value })}
      />
      <button
        className="Note-form-btn"
        type="button"
        onClick={onSubmit}
        disabled={submitDisabled}
      >
        {submitLabel}
      </button>
    </div>
  );
}

export default NoteForm;
