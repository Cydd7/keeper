import React from "react";
import "./Note.css";
import deleteIcon from "../assets/images/del_white.png";

function Note({ title, content, onOpen, onDelete }) {
  const text = (content ?? "").trimEnd();

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    }
  }

  return (
    <div className="Note">
      <div
        className="Note-main"
        role="button"
        tabIndex={0}
        aria-label={!title && !text ? "Empty note" : undefined}
        onClick={onOpen}
        onKeyDown={handleKeyDown}
      >
        {title && <h2>{title}</h2>}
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
