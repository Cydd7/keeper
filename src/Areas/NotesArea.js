import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Masonry from "masonry-layout";
import Modal from "react-modal";
import "./NotesArea.css";
import Loader from "../components/Loader";
import Note from "../components/Note";
import NoteForm from "../components/NoteForm";
import { deleteNote, restoreNote, updateNote } from "../components/Utils";

// masonry-layout positions the cards. One instance lives as long as the grid
// and re-lays it out whenever the notes change.
const GRID_OPTIONS = {
  itemSelector: ".Note",
  columnWidth: 0,
  fitWidth: true,
  gutter: 0,
  transitionDuration: 0,
};

// The old editor could save line breaks in a title, such as "Groceries\n\n"
// when Enter was pressed after it. The dialog opens a title on one line, as
// its card shows it, and that is what closing it compares against.
const oneLine = (title) => (title ?? "").replace(/\s*\n\s*/g, " ").trim();

function NotesArea({
  uid,
  notes,
  query,
  totalCount,
  loading,
  loadFailed,
  notify,
}) {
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
    setEditing({ note, title: oneLine(note.title), content: note.content ?? "" });
  }

  // Deletes straight away, and offers Undo in the toast.
  function removeNote(note, message) {
    deleteNote(uid, note.id).catch(() =>
      notify({ message: "Couldn't delete the note. Try again." })
    );
    notify({
      message,
      actionLabel: "Undo",
      onAction: () =>
        restoreNote(uid, note).catch(() =>
          notify({ message: "Couldn't restore the note." })
        ),
    });
  }

  // Closing the dialog, by any route, saves what changed. A note emptied of
  // everything is deleted instead, with Undo. If the save is refused, the
  // dialog comes back with the changes, unless another note is open by then.
  function closeEditor() {
    const { note, title, content } = editing;
    const changed =
      title !== oneLine(note.title) || content !== (note.content ?? "");
    if (changed && title.trim() === "" && content.trim() === "") {
      removeNote(note, "Empty note deleted");
    } else if (changed) {
      updateNote(uid, note.id, { title, content }).catch(() => {
        notify({
          message: "Couldn't save your note. Check your connection and try again.",
        });
        setEditing((current) => current ?? { note, title, content });
      });
    }
    setEditing(null);
  }

  let message = null;
  if (loadFailed) {
    message = "Couldn't load your notes. Check your connection and reload the page.";
  } else if (!loading && totalCount === 0) {
    message = "Notes you add appear here.";
  } else if (totalCount > 0 && notes.length === 0) {
    message = `No notes match “${query}”.`;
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

      {loading && <Loader label="Loading notes" />}
      {message && <p className="NotesArea-message">{message}</p>}

      <div className="grid" ref={gridRef}>
        {notes.map((note) => (
          <Note
            key={note.id}
            title={note.title}
            content={note.content}
            onOpen={() => openEditor(note)}
            onDelete={() => removeNote(note, "Note deleted")}
          />
        ))}
      </div>
    </div>
  );
}

export default NotesArea;
