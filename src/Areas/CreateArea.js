import React, { useState } from "react";
import "./CreateArea.css";
import NoteForm from "../components/NoteForm";
import { addNote } from "../components/Utils";

const EMPTY_NOTE = { title: "", content: "" };

// The "Take a note..." form at the top of the notes screen.
function CreateArea({ uid }) {
  const [draft, setDraft] = useState(EMPTY_NOTE);
  const isBlank = draft.title.trim() === "" && draft.content.trim() === "";

  function handleAdd() {
    if (isBlank) return;
    addNote(uid, draft).catch((error) => alert(error.message));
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
