import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { PreferencesProvider } from "./preferences/Preferences";
import "./preferences/Preferences.css";

import { HashRouter } from "react-router-dom";
import store from "./store/store";
import { Provider } from "react-redux";

const local = import.meta.env.DEV || import.meta.env.VITE_APP_ENV === 'local';
if (local) {
  const api = new URL(import.meta.env.VITE_API_URL || '', window.location.origin);
  if (!['localhost','127.0.0.1','[::1]'].includes(api.hostname)) throw new Error('Desarrollo: VITE_API_URL debe apuntar a localhost');
}
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <HashRouter>
        <PreferencesProvider><App /></PreferencesProvider>
      </HashRouter>
    </Provider>
  </React.StrictMode>
);
