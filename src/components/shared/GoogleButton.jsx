import { usePreferences, useTranslation } from "../../preferences/Preferences";
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import getConfigToken from '../../services/getConfigToken';
let scriptPromise;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!scriptPromise) scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => window.google?.accounts?.id ? resolve(window.google) : reject(new Error('No se pudo cargar Google.'));
    script.onerror = () => {
      script.remove();
      reject(new Error('No se pudo cargar Google. Revisa tu conexión.'));
    };
    document.head.appendChild(script);
  }).catch(error => {
    scriptPromise = null;
    throw error;
  });
  return scriptPromise;
}

export default function GoogleButton({ purpose = 'login', onResult, onBusy, disabled = false }) {
  const root = useRef(null);
  const { language } = usePreferences();
  const t = useTranslation();
  const locale = useRef(language);
  const repaint = useRef(null);
  locale.current = language;
  useEffect(() => { repaint.current?.(); }, [language]);
  const callback = useRef(onResult);
  const busyCallback = useRef(onBusy);
  const blocked = useRef(disabled);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  callback.current = onResult;
  busyCallback.current = onBusy;
  blocked.current = disabled;

  useEffect(() => {
    let used = false;
    let timer;
    let resizeObserver;
    const controller = new AbortController();
    const config = {
      ...(purpose === 'link' ? getConfigToken() : {}),
      signal: controller.signal,
      timeout: 15000,
    };
    const endpoint = `${import.meta.env.VITE_API_URL}/users/google/${purpose}`;
    const fail = err => {
      if (controller.signal.aborted) return;
      clearTimeout(timer);
      repaint.current = null;
      resizeObserver?.disconnect();
      root.current?.replaceChildren();
      setError(err.response?.data?.message || 'No se pudo continuar con Google. Inténtalo nuevamente.');
      setState('error');
    };
    setState('loading');
    setError('');
    async function setup() {
      const { data } = await axios.post(endpoint + '/challenge', {}, config);
      const google = await loadGoogle();
      if (controller.signal.aborted) return;
      google.accounts.id.initialize({
        client_id: data.clientId,
        nonce: data.nonce,
        auto_select: false,
        button_auto_select: false,
        use_fedcm_for_button: false,
        ux_mode: 'popup',
        callback: async response => {
          if (used || blocked.current || controller.signal.aborted) return;
          used = true;
          clearTimeout(timer);
          root.current?.replaceChildren();
          setState('verifying');
          busyCallback.current?.(true);
          try {
            const { data: result } = await axios.post(endpoint, {
              credential: response.credential,
              challengeId: data.challengeId,
            }, config);
            if (!controller.signal.aborted) {
              callback.current(result);
              setState('done');
            }
          } catch (err) {
            fail(err);
          } finally {
            if (!controller.signal.aborted) busyCallback.current?.(false);
          }
        },
      });
      const buttonRoot = root.current;
      let renderedWidth = 0;
      let renderedLocale;
      function renderButton() {
        if (used || controller.signal.aborted) return;
        const width = Math.floor(Math.min(400, buttonRoot.clientWidth));
        if (!width || (width === renderedWidth && locale.current === renderedLocale)) return;
        renderedWidth = width;
        renderedLocale = locale.current;
        buttonRoot.replaceChildren();
        google.accounts.id.renderButton(buttonRoot, {
          type: 'standard',
          theme: 'outline',
          size: 'medium',
          text: purpose === 'link' ? 'continue_with' : 'signin_with',
          shape: 'rectangular',
          width,
          locale: renderedLocale,
        });
      }
      repaint.current = renderButton;
      renderButton();
      if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(renderButton);
        resizeObserver.observe(buttonRoot);
      }
      setState('ready');
      timer = setTimeout(() => fail(new Error('Intento expirado')), 5 * 60 * 1000);
    }
    setup().catch(fail);
    return () => {
      controller.abort();
      repaint.current = null;
      resizeObserver?.disconnect();
      clearTimeout(timer);
      root.current?.replaceChildren();
    };
  }, [purpose, attempt]);

  return (
    <div className="idr-google-access">
      <div ref={root} inert={disabled ? true : undefined} />
      {state === 'loading' && <p role="status">{t("Preparando acceso con Google…")}</p>}
      {state === 'verifying' && <p role="status">{t("Verificando cuenta de Google…")}</p>}
      {state === 'error' && <>
        <p role="alert">{error}</p>
        <button type="button" className="idr-login-text-button" onClick={() => setAttempt(n => n + 1)}>{t("Reintentar con Google")}</button>
      </>}
    </div>
  );
}
