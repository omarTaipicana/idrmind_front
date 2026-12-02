import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

import { HashRouter } from "react-router-dom";
import store from "./store/store";
import { Provider } from "react-redux";

const local = import.meta.env.DEV || import.meta.env.VITE_APP_ENV === 'local';
if (local) {
  const api = new URL(import.meta.env.VITE_API_URL || '', window.location.origin);
  if (!['localhost','127.0.0.1','[::1]'].includes(api.hostname)) throw new Error('Desarrollo: VITE_API_URL debe apuntar a localhost');
  const banner = document.createElement('div');
  banner.textContent = 'iDr.Mind · DESARROLLO LOCAL — no usar datos reales';
  banner.style.cssText = 'background:#78350f;color:white;text-align:center;padding:6px;font:600 12px system-ui;position:relative;z-index:9999';
  document.body.prepend(banner);
}
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <HashRouter>
        <App />
      </HashRouter>
    </Provider>
  </React.StrictMode>
);
