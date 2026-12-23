import { useTranslation } from "../../preferences/Preferences";
import { createContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { LuMenu, LuPanelLeftClose, LuPanelLeftOpen, LuX } from "react-icons/lu";
import "./styles/AdministrativeLayout.css";

export const ModuleNavigation = createContext(null);
const preference = "idrmind.sidebar.collapsed";

export default function AdministrativeLayout({ children }) {
  const t = useTranslation();
  const { pathname } = useLocation();
  const [target, setTarget] = useState(null);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(preference) === "true");
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleLabel = collapsed ? t("Expandir secciones") : t("Colapsar secciones");

  useEffect(() => setMobileOpen(false), [pathname]);

  function toggleCollapsed() {
    localStorage.setItem(preference, String(!collapsed));
    setCollapsed(!collapsed);
  }

  return (
    <div className={`admin-shell${collapsed ? " admin-shell--collapsed" : ""}`}>
      <aside className="admin-shell__sidebar" aria-label={t("Menú del módulo")}>
        <button className="admin-shell__toggle admin-shell__mobile" type="button"
          aria-label={mobileOpen ? t("Cerrar secciones del módulo") : t("Abrir secciones del módulo")}
          aria-expanded={mobileOpen} aria-controls="platform-navigation"
          onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <LuX aria-hidden="true" /> : <LuMenu aria-hidden="true" />}
          <span>{t("Secciones del módulo")}</span>
        </button>
        <button className="admin-shell__toggle admin-shell__desktop" type="button"
          aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed}
          aria-controls="platform-navigation" onClick={toggleCollapsed}>
          {collapsed ? <LuPanelLeftOpen aria-hidden="true" /> : <LuPanelLeftClose aria-hidden="true" />}
        </button>
        <div ref={setTarget} id="platform-navigation" className={mobileOpen ? "admin-shell__sections--open" : undefined} />
      </aside>
      <ModuleNavigation.Provider value={target ? { target, close: () => setMobileOpen(false) } : null}>
        <div className="admin-shell__content">{children}</div>
      </ModuleNavigation.Provider>
    </div>
  );
}
