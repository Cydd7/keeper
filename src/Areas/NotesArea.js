import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Masonry from "masonry-layout";
import Modal from "react-modal";
import "./NotesArea.css";
import Note from "../components/Note";
import NoteForm from "../components/NoteForm";
import { deleteNote, updateNote } from "../components/Utils";

// masonry-layout positions the cards. One instance lives as long as the grid
// and re-lays it out whenever the notes change.
const GRID_OPTIONS = {
  itemSelector: ".Note",
  columnWidth: 0,
  fitWidth: true,
  gutter: 0,
  transitionDuration: 0,
};

function NotesArea({ uid, notes }) {
  // The note open in the edit dialog, with its edited title and body.
  const [editing, setEditing] = useState(null);
  const [visible, setVisible] = useState(false);
  const gridRef = useRef(null);
  const masonryRef = useRef(null);

  useEffect(() => {
    setVisible(true);
  }, []);

  useLayoutEffect(() => {
    const masonry = new Masonry(gridRef.current, GRID_OPTIONS);
    masonryRef.current = masonry;
    return () => {
      masonry.destroy();
      masonryRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    masonryRef.current.reloadItems();
    masonryRef.current.layout();
  }, [notes]);

  function openEditor(note) {
    setEditing({ note, title: note.title ?? "", content: note.content ?? "" });
  }

  // Closing the dialog, by any route, saves what changed.
  function closeEditor() {
    const { note, title, content } = editing;
    if (title !== (note.title ?? "") || content !== (note.content ?? "")) {
      updateNote(uid, note.id, { title, content }).catch((error) =>
        alert(error.message)
      );
    }
    setEditing(null);
  }

  return (
    <div
      className={`NotesArea ${
        visible ? "NotesArea-visible" : "NotesArea-invisible"
      }`}
    >
      <Modal
        isOpen={editing !== null}
        onRequestClose={closeEditor}
        contentLabel="Edit note"
        className="EditNote"
        overlayClassName="EditNote-overlay"
      >
        {editing && (
          <NoteForm
            title={editing.title}
            content={editing.content}
            onChange={(fields) =>
              setEditing((current) => ({ ...current, ...fields }))
            }
            onSubmit={closeEditor}
            submitLabel="Close"
            className="Note-form-editing"
          />
        )}
      </Modal>

      <div className="grid" ref={gridRef}>
        {notes.map((note) => (
          <Note
            key={note.id}
            title={note.title}
            content={note.content}
            onOpen={() => openEditor(note)}
            onDelete={() =>
              deleteNote(uid, note.id).catch((error) => alert(error.message))
            }
          />
        ))}
      </div>
    </div>
  );
}

export default NotesArea;
