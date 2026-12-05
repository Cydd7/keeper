import React, { useLayoutEffect, useRef } from "react";
import "./NoteForm.css";

// Grows a textarea to fit its text, so a note never scrolls inside the form.
function useAutosize(ref, value) {
  useLayoutEffect(() => {
    const textarea = ref.current;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [ref, value]);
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
