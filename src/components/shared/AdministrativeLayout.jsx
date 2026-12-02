import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { LuBuilding2, LuLayoutDashboard, LuMenu, LuPanelLeftClose, LuPanelLeftOpen, LuShieldCheck, LuTicket, LuUsers, LuX } from "react-icons/lu";
import useSessionAccess from "../../hooks/useSessionAccess";
import "./styles/AdministrativeLayout.css";

const entries = [
  ["dashboard", "/dashboard", "Dashboard", LuLayoutDashboard],
  ["users", "/admin/usuarios", "Directorio de usuarios", LuUsers],
  ["organizations", "/admin/empresas", "Empresas y secciones", LuBuilding2],
  ["coupons", "/admin/cupones", "Cupones y beneficios", LuTicket],
  ["principal", "/admin/roles", "Roles y permisos", LuShieldCheck],
];

export default function AdministrativeLayout() {
  const {data} = useSessionAccess();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return <div className={`admin-shell${collapsed ? " admin-shell--collapsed" : ""}`}>
    <header className="admin-shell__header">
      <button className="admin-shell__toggle admin-shell__mobile" type="button"
        aria-label={mobileOpen ? "Cerrar navegación" : "Abrir navegación"}
        aria-expanded={mobileOpen} aria-controls="admin-navigation" onClick={() => setMobileOpen(open => !open)}>
        {mobileOpen ? <LuX /> : <LuMenu />}
      </button>
      <Link className="admin-shell__brand" to="/home"><strong>iDr.Mind</strong><span>Administración</span></Link>
      <div className="admin-shell__links"><Link to="/home">Ir al inicio</Link><Link to="/">Portal público</Link></div>
    </header>
    <aside className={`admin-shell__sidebar${mobileOpen ? " admin-shell__sidebar--open" : ""}`}>
      <button className="admin-shell__toggle admin-shell__desktop" type="button"
        aria-label={collapsed ? "Expandir navegación" : "Colapsar navegación"}
        aria-expanded={!collapsed} aria-controls="admin-navigation" onClick={() => setCollapsed(value => !value)}>
        {collapsed ? <LuPanelLeftOpen /> : <LuPanelLeftClose />}
      </button>
      <nav id="admin-navigation" aria-label="Navegación administrativa">
        {entries.filter(([page]) => data?.pages?.[page]).map(([, path, label, Icon]) =>
          <NavLink key={path} to={path} title={collapsed ? label : undefined} onClick={() => setMobileOpen(false)}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </NavLink>
        )}
      </nav>
    </aside>
    <div className="admin-shell__content"><Outlet /></div>
  </div>;
}
