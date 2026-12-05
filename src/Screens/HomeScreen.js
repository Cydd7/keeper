import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";

import Header from "../Areas/Header";
import Footer from "../Areas/Footer";
import CreateArea from "../Areas/CreateArea";
import NotesArea from "../Areas/NotesArea";
import { selectUser } from "../features/userSlice";
import "./HomeScreen.css";
import Toast from "../components/Toast";
import { subscribeToNotes } from "../components/Utils";

function HomeScreen() {
  const [notesList, setNotesList] = useState([]);
  const [list, setList] = useState([]);
  const [toast, setToast] = useState(null);
  const user = useSelector(selectUser);

  const uid = user.uid;

  // Shows a message in the toast, replacing whatever it showed before.
  const notify = useCallback(
    (next) => setToast({ ...next, id: Date.now() + Math.random() }),
    []
  );
  const dismissToast = useCallback(() => setToast(null), []);

  // Listen to this user's notes while the screen is open, and stop when it closes.
  useEffect(() => {
    return subscribeToNotes(
      uid,
      (notes) => {
        setList(notes);
        setNotesList(notes);
      },
      () =>
        notify({
          message:
            "Couldn't load your notes. Check your connection and reload the page.",
        })
    );
  }, [uid, notify]);

  return (
    <div className="HomeScreen">
      <Header setNotesList={setNotesList} list={list} />
      <CreateArea uid={uid} notify={notify} />
      <NotesArea uid={uid} notes={notesList} notify={notify} />
      <Footer />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default HomeScreen;
