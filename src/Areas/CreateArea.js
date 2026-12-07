import React, { useState } from "react";
import "./CreateArea.css";
import NoteForm from "../components/NoteForm";
import { addNote } from "../components/Utils";

const EMPTY_NOTE = { title: "", content: "" };

const isBlankNote = (note) =>
  note.title.trim() === "" && note.content.trim() === "";

// The "Take a note..." form at the top of the notes screen.
function CreateArea({ uid, notify }) {
  const [draft, setDraft] = useState(EMPTY_NOTE);
  const isBlank = isBlankNote(draft);

  function handleAdd() {
    if (isBlank) return;
    const note = draft;
    // If the save is refused, the note goes back in the form, unless a new
    // one has been started there since.
    addNote(uid, note).catch(() => {
      notify({
        message: "Couldn't save your note. Check your connection and try again.",
      });
      setDraft((current) => (isBlankNote(current) ? note : current));
    });
    setDraft(EMPTY_NOTE);
  }

  return (
    <div className="CreateArea">
      <NoteForm
        title={draft.title}
        content={draft.content}
        onChange={setDraft}
        onSubmit={handleAdd}
        submitLabel="Add"
        submitDisabled={isBlank}
      />
    </div>
  );
}

export default CreateArea;
