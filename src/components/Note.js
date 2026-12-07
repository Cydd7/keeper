import React from "react";
import "./Note.css";
import deleteIcon from "../assets/images/del_white.png";

// The old editor could leave line breaks around a note's text, or save a
// title that is only a line break; cards show neither.
function Note({ noteId, title, content, onOpen, onDelete }) {
  const heading = (title ?? "").trim();
  const text = (content ?? "").trimEnd();

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    }
  }

  return (
    <div className="Note" data-note-id={noteId}>
      <div
        className="Note-main"
        role="button"
        tabIndex={0}
        aria-label={!heading && !text ? "Empty note" : undefined}
        onClick={onOpen}
        onKeyDown={handleKeyDown}
      >
        {heading && <h2>{heading}</h2>}
        {text && <p>{text}</p>}
      </div>

      <div className="Note-options">
        <button
          type="button"
          className="Note-delete"
          aria-label="Delete note"
          onClick={onDelete}
        >
          <img src={deleteIcon} alt="" width="17" height="17" />
        </button>
      </div>
    </div>
  );
}

export default Note;
