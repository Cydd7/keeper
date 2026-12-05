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

function NotesArea({ uid, notes, editNote, setEditNote }) {
  const [modalIsOpen, setIsOpen] = useState(false);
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

  // ! Modal
  Modal.setAppElement("#root");
  const customModalStyles = {
    overlay: {
      backgroundColor: "rgba(0,0,0,0.4)",
      animation: "fadein 0.5s",
    },
    content: {
      margin: "10vh auto",
      width: "50%",
      padding: "0px",
      borderRadius: "7px",
      backgroundColor: "rgba(40,40,40,0.9)",
      animation: "fadein 0.5s",
    },
  };
  function openNote(note) {
    Modal.noteData = note.id;
    setEditNote({ title: note.title ?? "", content: note.content ?? "" });
    setIsOpen(true);
  }
  function closeModal() {
    const original = notes.find((note) => note.id === Modal.noteData);
    if (
      editNote.title !== original.title ||
      editNote.content !== original.content
    ) {
      updateNote(uid, Modal.noteData, editNote).catch((error) =>
        alert(error.message)
      );
      setEditNote({ title: "", content: "" });
    }
    setIsOpen(false);
  }

  return (
    <div
      className={`NotesArea ${
        visible ? "NotesArea-visible" : "NotesArea-invisible"
      }`}
    >
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={closeModal}
        style={customModalStyles}
        contentLabel="Example Modal"
      >
        <NoteForm
          title={editNote.title}
          content={editNote.content}
          onChange={setEditNote}
          onSubmit={closeModal}
          submitLabel="Close"
          className="Note-form-editing"
        />
      </Modal>

      <div className="grid" ref={gridRef}>
        {notes.map((note) => (
          <Note
            key={note.id}
            title={note.title}
            content={note.content}
            onOpen={() => openNote(note)}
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
