import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";

import Header from "../Areas/Header";
import Footer from "../Areas/Footer";
import CreateArea from "../Areas/CreateArea";
import NotesArea from "../Areas/NotesArea";
import { selectUser } from "../features/userSlice";
import "./HomeScreen.css";
import Toast from "../components/Toast";
import { filterNotes } from "../components/filterNotes";
import { subscribeToNotes } from "../components/Utils";

function HomeScreen() {
  const [notes, setNotes] = useState([]);
  // "loading" until the first snapshot arrives, then "ready", or "failed".
  const [status, setStatus] = useState("loading");
  const [query, setQuery] = useState("");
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
      (latest) => {
        setNotes(latest);
        setStatus("ready");
      },
      () => {
        setStatus("failed");
        notify({
          message:
            "Couldn't load your notes. Check your connection and reload the page.",
        });
      }
    );
  }, [uid, notify]);

  const visibleNotes = useMemo(() => filterNotes(notes, query), [notes, query]);

  return (
    <div className="HomeScreen">
      <Header onSearch={setQuery} />
      <CreateArea uid={uid} notify={notify} />
      <NotesArea
        uid={uid}
        notes={visibleNotes}
        query={query}
        totalCount={notes.length}
        loading={status === "loading"}
        loadFailed={status === "failed"}
        notify={notify}
      />
      <Footer />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default HomeScreen;
