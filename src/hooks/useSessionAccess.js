import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";

const pending = { data: null, error: false };

export default function useSessionAccess({ keepVisible = false } = {}) {
  const token = localStorage.getItem("token");
  const { key } = useLocation();
  const [state, setState] = useState(pending);

  useEffect(() => {
    if (!token) {
      setState(pending);
      return;
    }

    let controller;
    async function refresh() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/users/me/access`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: request.signal,
        });
        if (!request.signal.aborted && localStorage.getItem("token") === token) {
          setState({ token, key, data, error: false });
        }
      } catch (error) {
        if (request.signal.aborted || localStorage.getItem("token") !== token) return;
        const forbidden = [401, 403].includes(error.response?.status);
        setState(previous => ({
          token, key, error: true,
          data: keepVisible && !forbidden && previous.token === token ? previous.data : null,
        }));
      }
    }

    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [token, key, keepVisible]);

  return token && state.token === token && (keepVisible || state.key === key) ? state : pending;
}
