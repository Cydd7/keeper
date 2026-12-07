import React, { useState, useEffect } from "react";
import { getAuth, signOut } from "firebase/auth";
import { useDispatch } from "react-redux";
import { logout } from "../features/userSlice";
import "./Header.css";

// The app bar. On the notes screen it has the search box and the sign-out
// button; `simple` leaves just the name, for the sign-in and loading screens.
function Header({ onSearch, simple }) {
  const [search, setSearch] = useState("");
  // Whether a mouse pointer is over the search box. The clear button shows
  // then, as browsers do with their own. Only a mouse counts: on a touch
  // screen, the tap that showed the button would land on it and clear the
  // search.
  const [mouseOver, setMouseOver] = useState(false);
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
              className={`Header-search-input${mouseOver ? " Header-search-input-mouse-over" : ""}`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setMouseOver(true);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setMouseOver(false);
              }}
              // A finger or pen pressing the box hides the button at once, even
              // with a mouse pointer resting there: its tap would otherwise land
              // on a button the person cannot see.
              onPointerDown={(event) => {
                if (event.pointerType !== "mouse") setMouseOver(false);
              }}
              // The mouse moving on the box again shows the button again.
              onPointerMove={(event) => {
                if (event.pointerType === "mouse") setMouseOver(true);
              }}
            />
          </form>

          <div className="Header-logout">
            <button
              type="button"
              className="Header-logout-btn"
              aria-label="Sign Out"
              onClick={() => {
                dispatch(logout());
                signOut(getAuth());
              }}
            >
              <span className="Header-logout-text">Sign Out</span>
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
