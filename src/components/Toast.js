import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./Toast.css";

const SHOW_FOR_MS = 6000;

const holdsFocus = (element) => element?.contains(document.activeElement) ?? false;

// A short message at the bottom of the screen, with an optional action such as
// Undo. The status region is always there, so screen readers announce each new
// message as it appears. It is rendered outside the app's root element, which
// the edit dialog hides from screen readers while it is open.
//
// A toast with takeFocus puts focus on its action. Focus can't stay in a toast
// that goes, or move past it, the last thing on the page, so the toast hands it
// back through onFocusLeave(acted) first: when it times out, when its action
// is used, and when Tab is pressed on the action.
function Toast({ toast, onDismiss }) {
  const id = toast?.id;
  const takeFocus = toast?.takeFocus;
  const onFocusLeave = toast?.onFocusLeave;
  const boxRef = useRef(null);
  const actionRef = useRef(null);

  useEffect(() => {
    if (id === undefined) return;
    if (takeFocus) actionRef.current?.focus();
    const timer = setTimeout(() => {
      if (holdsFocus(boxRef.current)) onFocusLeave?.(false);
      onDismiss();
    }, SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [id, takeFocus, onFocusLeave, onDismiss]);

  function runAction() {
    const hadFocus = holdsFocus(boxRef.current);
    toast.onAction();
    if (hadFocus) onFocusLeave?.(true);
    onDismiss();
  }

  function handleActionKeyDown(event) {
    if (event.key === "Tab" && !event.shiftKey && onFocusLeave) {
      event.preventDefault();
      onFocusLeave(false);
    }
  }

  return createPortal(
    <div className="Toast-region" role="status">
      {toast && (
        <div className="Toast" ref={boxRef}>
          <span className="Toast-message">{toast.message}</span>
          {toast.actionLabel && (
            <button
              ref={actionRef}
              type="button"
              className="Toast-action"
              onClick={runAction}
              onKeyDown={handleActionKeyDown}
            >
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
