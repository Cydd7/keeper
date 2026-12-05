import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import "./Toast.css";

const SHOW_FOR_MS = 6000;

// A short message at the bottom of the screen, with an optional action such as
// Undo. The status region is always there, so screen readers announce each new
// message as it appears. It is rendered outside the app's root element, which
// the edit dialog hides from screen readers while it is open.
function Toast({ toast, onDismiss }) {
  const id = toast?.id;

  useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(onDismiss, SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  function runAction() {
    toast.onAction();
    onDismiss();
  }

  return createPortal(
    <div className="Toast-region" role="status">
      {toast && (
        <div className="Toast">
          <span className="Toast-message">{toast.message}</span>
          {toast.actionLabel && (
            <button type="button" className="Toast-action" onClick={runAction}>
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>,
    document.body
  );
}

export default Toast;
