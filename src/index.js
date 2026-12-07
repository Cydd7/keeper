import React from "react";
import { createRoot } from "react-dom/client";
import Modal from "react-modal";
import App from "./App";
import { store } from "./app/store";
import { Provider } from "react-redux";

// While a dialog is open, screen readers are kept out of the page behind it.
Modal.setAppElement("#root");

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);
