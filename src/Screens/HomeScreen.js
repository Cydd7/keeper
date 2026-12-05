import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";

import Header from "../Areas/Header";
import Footer from "../Areas/Footer";
import CreateArea from "../Areas/CreateArea";
import NotesArea from "../Areas/NotesArea";
import { selectUser } from "../features/userSlice";
import "./HomeScreen.css";
import { subscribeToNotes } from "../components/Utils";

function HomeScreen() {
  const [notesList, setNotesList] = useState([]);
  const [list, setList] = useState([]);
  const [editNote, setEditNote] = useState({ title: "", content: "" });
  const user = useSelector(selectUser);

  const uid = user.uid;

  // Listen to this user's notes while the screen is open, and stop when it closes.
  useEffect(() => {
    return subscribeToNotes(
      uid,
      (notes) => {
        setList(notes);
        setNotesList(notes);
      },
      (error) => console.error("Couldn't load notes:", error)
    );
  }, [uid]);

  return (
    <div className="HomeScreen">
      <Header setNotesList={setNotesList} list={list} />
      <CreateArea uid={uid} />
      <NotesArea
        uid={uid}
        notes={notesList}
        editNote={editNote}
        setEditNote={setEditNote}
      />
      <Footer />
    </div>
  );
}

export default HomeScreen;
