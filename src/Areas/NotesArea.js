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

// The dialog's fields differ from the text as it was opened or last saved.
const hasUnsavedChanges = ({ title, content, saved }) =>
  title !== saved.title || content !== saved.content;

const SAVE_FAILED = "Couldn't save your note. Check your connection and try again.";

// Enter or Space on a button clicks it with detail 0; a mouse click or a tap
// has detail 1.
const fromKeyboard = (event) => event?.type === "keydown" || event?.detail === 0;

// Puts focus on a note's card, or on the add form's Title field when the note
// isn't in the grid.
function focusNoteOrForm(grid, id) {
  const card = [...grid.querySelectorAll(".Note")].find(
    (element) => element.dataset.noteId === id
  );
  const target = card
    ? card.querySelector(".Note-main")
    : document.querySelector(".CreateArea .Note-form-title");
  target?.focus();
}

function NotesArea({
  uid,
  notes,
  query,
  totalCount,
  loading,
  loadFailed,
  notify,
}) {
  // The note open in the edit dialog, with its edited title and body, and the
  // title and body as they were opened or last saved.
  const [editing, setEditing] = useState(null);
  const [visible, setVisible] = useState(false);
  const gridRef = useRef(null);
  const masonryRef = useRef(null);
  // The note whose card takes focus when Undo from the keyboard brings it back.
  const restoringRef = useRef(null);
  // A note emptied in the dialog, deleted once the dialog has closed.
  const emptiedRef = useRef(null);
  // The edit dialog, while it is open.
  const dialogRef = useRef(null);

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
    const restoring = restoringRef.current;
    if (restoring !== null && notes.some((note) => note.id === restoring)) {
      restoringRef.current = null;
      focusNoteOrForm(gridRef.current, restoring);
    }
  }, [notes]);

  function openEditor(note) {
    const fields = { title: oneLine(note.title), content: note.content ?? "" };
    setEditing({ note, ...fields, saved: fields });
  }

  // Leaving the page is one more way out of the dialog. While the dialog has
  // unsaved changes, closing or reloading the page asks first. When the page
  // is hidden (another tab or app, or a locked phone, which may then discard
  // it), the changes are saved as Close saves them, and the dialog stays open.
  // A note emptied of everything waits for Close and its Undo.
  useEffect(() => {
    if (editing === null || !hasUnsavedChanges(editing)) return undefined;
    const { note, title, content, saved } = editing;

    function askBeforeLeaving(event) {
      event.preventDefault();
      event.returnValue = true;
    }

    function saveWhenHidden() {
      if (document.visibilityState !== "hidden") return;
      if (title.trim() === "" && content.trim() === "") return;
      const savedNote = { ...note, title, content };
      setEditing((current) =>
        current?.note === note
          ? { ...current, note: savedNote, saved: { title, content } }
          : current
      );
      // A refused save leaves the changes unsaved again, so leaving asks and
      // Close tries again. A dialog closed by then comes back with them.
      updateNote(uid, note.id, { title, content }).catch(() => {
        notify({ message: SAVE_FAILED });
        setEditing((current) =>
          current?.note === savedNote
            ? { ...current, note, saved }
            : current ?? { note, title, content, saved }
        );
      });
    }

    window.addEventListener("beforeunload", askBeforeLeaving);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      window.removeEventListener("beforeunload", askBeforeLeaving);
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [editing, uid, notify]);

  // Deletes straight away, and offers Undo in the toast. A delete made from the
  // keyboard puts focus on Undo; if focus is still there when the toast goes,
  // it moves back into the edit dialog if one is open, or else to the restored
  // note, or else to the note now in this one's place.
  function removeNote(note, message, byKeyboard = false) {
    const index = notes.findIndex((other) => other.id === note.id);
    const nextId = (notes[index + 1] ?? notes[index - 1])?.id;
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
      takeFocus: byKeyboard,
      onFocusLeave: (undone) => {
        if (dialogRef.current) dialogRef.current.focus();
        else if (undone) restoringRef.current = note.id;
        else focusNoteOrForm(gridRef.current, nextId);
      },
    });
  }

  // Closing the dialog, by any route, saves what changed since it was opened
  // or last saved. A note emptied of everything is deleted instead, with Undo.
  // If the save is refused, the dialog comes back with the changes, unless
  // another note is open by then.
  function closeEditor(event) {
    const { note, title, content, saved } = editing;
    const changed = hasUnsavedChanges(editing);
    if (changed && title.trim() === "" && content.trim() === "") {
      emptiedRef.current = { note, byKeyboard: fromKeyboard(event) };
    } else if (changed) {
      updateNote(uid, note.id, { title, content }).catch(() => {
        notify({ message: SAVE_FAILED });
        setEditing((current) => current ?? { note, title, content, saved });
      });
    }
    setEditing(null);
  }

  // The dialog has handed focus back to the note's card by now, so the Undo
  // toast can take it from there.
  function deleteEmptiedNote() {
    const emptied = emptiedRef.current;
    if (emptied === null) return;
    emptiedRef.current = null;
    removeNote(emptied.note, "Empty note deleted", emptied.byKeyboard);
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
        onAfterClose={deleteEmptiedNote}
        contentRef={(node) => (dialogRef.current = node)}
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
            noteId={note.id}
            title={note.title}
            content={note.content}
            onOpen={() => openEditor(note)}
            onDelete={(event) =>
              removeNote(note, "Note deleted", fromKeyboard(event))
            }
          />
        ))}
      </div>
    </div>
  );
}

export default NotesArea;
