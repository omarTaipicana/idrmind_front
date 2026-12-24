import { useLocation, useNavigate } from "react-router-dom";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { LuLanguages, LuMoon, LuSettings2, LuSun } from "react-icons/lu";
import { languages, translate } from "./catalog";

const themeKey = "idrmind.theme";
const languageKey = "idrmind.language";
const Context = createContext(null);

function read(key, allowed, fallback) {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Preference remains available for this session. */ }
}

const themeValues = ["light", "dark"];
const languageValues = Object.keys(languages);

export function PreferencesProvider({ children }) {
  const { pathname, search, hash, key } = useLocation();
  const navigate = useNavigate();
  const requestedLanguage = new URLSearchParams(search).get("lang");
  const linkLanguage = languageValues.includes(requestedLanguage) ? requestedLanguage : null;
  const [theme, updateTheme] = useState(() => read(themeKey, themeValues, "light"));
  const [language, updateLanguage] = useState(() => linkLanguage || read(languageKey, languageValues, "es"));

  useEffect(() => {
    if (linkLanguage) {
      store(languageKey, linkLanguage);
      updateLanguage(linkLanguage);
    }
  }, [linkLanguage, key]);

  useEffect(() => {
    document.documentElement.dataset.idrTheme = theme;
    document.documentElement.lang = language;
  }, [theme, language]);

  useEffect(() => {
    function sync(event) {
      if (!event.key || event.key === themeKey) updateTheme(read(themeKey, themeValues, "light"));
      if (!event.key || event.key === languageKey) updateLanguage(read(languageKey, languageValues, "es"));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const setTheme = value => {
    store(themeKey, value);
    updateTheme(value);
  };
  const setLanguage = value => {
    if (!Object.hasOwn(languages, value)) return;
    store(languageKey, value);
    updateLanguage(value);
    if (linkLanguage && linkLanguage !== value) {
      const query = new URLSearchParams(search);
      query.set("lang", value);
      navigate({ pathname, search: query.toString(), hash }, { replace: true, preventScrollReset: true });
    }
  };

  return <Context.Provider value={{ theme, setTheme, language, setLanguage }}>
    {children}
  </Context.Provider>;
}

export function usePreferences() {
  return useContext(Context);
}

export function useTranslation() {
  const { language } = usePreferences();
  return (phrase, values) => translate(language, phrase, values);
}

export function PreferenceControls({ inline = false }) {
  const { theme, setTheme, language, setLanguage } = usePreferences();
  const t = useTranslation();
  const details = useRef(null);
  const trigger = useRef(null);

  const close = () => {
    details.current.open = false;
    trigger.current.focus();
  };

  useEffect(() => {
    function onPointerDown(event) {
      if (details.current?.open && !details.current.contains(event.target)) details.current.open = false;
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const languageSelect = (
    <label><LuLanguages aria-hidden="true" /> {t("Idioma")}
      <select value={language} onChange={event => setLanguage(event.target.value)}>
        {Object.entries(languages).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
      </select>
    </label>
  );
  if (inline) {
    const nextTheme = theme === "light" ? "dark" : "light";
    const Icon = nextTheme === "dark" ? LuMoon : LuSun;
    const themeLabel = t("Tema") + " · " + t(nextTheme === "dark" ? "Oscuro" : "Claro");
    return <div className="idr-preferences-inline" role="group" aria-label={t("Preferencias")}>
      {languageSelect}
      <button type="button" aria-label={themeLabel} title={themeLabel} onClick={() => setTheme(nextTheme)}>
        <Icon aria-hidden="true" />
      </button>
    </div>;
  }

  return <details className="idr-preferences" ref={details} onKeyDown={event => {
    if (event.key === "Escape" && details.current.open) {
      event.stopPropagation();
      close();
    }
  }}>
    <summary ref={trigger} aria-label={t("Preferencias")} title={t("Preferencias")}><LuSettings2 aria-hidden="true" /></summary>
    <div className="idr-preferences-panel">
      <fieldset>
        <legend>{t("Tema")}</legend>
        <div className="idr-preferences-themes">
          <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}><LuSun aria-hidden="true" /> {t("Claro")}</button>
          <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><LuMoon aria-hidden="true" /> {t("Oscuro")}</button>
        </div>
      </fieldset>
      {languageSelect}
      <button type="button" className="idr-preferences-close" onClick={close}>{t("Cerrar")}</button>
    </div>
  </details>;
}
