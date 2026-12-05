import React, { useState, useEffect } from "react";
import { getAuth, signOut } from "firebase/auth";
import { useDispatch } from "react-redux";
import { logout } from "../features/userSlice";
import "./Header.css";

// The app bar. On the notes screen it has the search box and the sign-out
// button; `simple` leaves just the name, for the sign-in and loading screens.
function Header({ onSearch, simple }) {
  const [search, setSearch] = useState("");
  const dispatch = useDispatch();

  // Search once typing pauses for 300 ms, not on every keystroke.
  useEffect(() => {
    if (!onSearch) return;
    const timeout = setTimeout(() => onSearch(search), 300);
    return () => clearTimeout(timeout);
  }, [search, onSearch]);

  return (
    <div className="Header">
      <h1>Keeper</h1>
      {!simple && (
        <>
          <form
            className="Header-search-form"
            role="search"
            onSubmit={(event) => event.preventDefault()}
          >
            <input
              type="search"
              aria-label="Search notes"
              placeholder="Search"
              className="Header-search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </form>

          <div className="Header-logout">
            <button
              type="button"
              className="Header-logout-btn"
              aria-label="Sign out"
              onClick={() => {
                dispatch(logout());
                signOut(getAuth());
              }}
            >
              <span className="Header-logout-text">Sign out</span>
              <i
                className="fa fa-power-off Header-logout-icon"
                aria-hidden="true"
              />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Header;
