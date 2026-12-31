import { useTranslation, PreferenceControls } from "../../preferences/Preferences";
import useSessionAccess from "../../hooks/useSessionAccess";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./styles/PrincipalHeader.css";
import { useDispatch } from "react-redux";
import { showAlert } from "../../store/states/alert.slice";
import useAuth from "../../hooks/useAuth";

import { FaBars, FaTimes } from "react-icons/fa";
import { LuChevronDown, LuClipboardList, LuHouse, LuLayoutDashboard, LuNetwork, LuSettings, LuWrench } from "react-icons/lu";

const groupIcons = {
  inicio: LuHouse,
  tools: LuWrench,
  operaciones: LuClipboardList,
  reportes: LuLayoutDashboard,
  afiliados: LuNetwork,
  admin: LuSettings,
};

const PrincipalHeader = () => {
  const t = useTranslation();
  

  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const { key: locationKey } = useLocation();
  const dispatch = useDispatch();

  const [, , , loggedUser, , , , , , , , , , user, setUserLogged] = useAuth();

  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);
  const role = token ? user?.role : null;
  const {data: access} = useSessionAccess({ keepVisible: true });
  const pages = token ? access?.pages : null;
  const superAdmin = pages?.principal === true;
  const canValidate = pages?.payments === true;
  const canSecretary = pages?.secretary === true;

  const navGroups = [
    { id: "inicio", label: "Inicio", items: [{ to: token ? "/home" : "/", label: "Inicio" }] },
    { id: "tools", label: "Herramientas", dropdown: true, items: [{ to: "/arkanum", label: "ARKANUM – Libros", tooltip: "Explora la biblioteca, lee y descarga libros en PDF." }, { to: "/enigcode", label: "EnigCode", tooltip: "Resuelve el reto en equipo y enciende el logo de tu empresa." }, { to: "/couch", label: "Herramientas Coach", tooltip: "Explora libros y recursos para seguir aprendiendo." }] },
    { id: "operaciones", label: "Operaciones", items: [
      canSecretary && { to: "/secre", label: "Secretaría" },
      canValidate && { to: "/validacion", label: pages?.paymentManagement ? "Validación" : "Consulta de pagos" },
    ] },
    { id: "reportes", label: "Reportes", items: [
      pages?.dashboard && { to: "/dashboard", label: "Dashboard" },
      superAdmin && { to: "/evaluacion-docente", label: "Informe de satisfacción" },
    ] },
    { id: "afiliados", label: token ? "Afiliados" : "Afíliate", items: [
      { to: "/afiliados", label: "Mi negocio" },
      pages?.affiliates && { to: "/admin-afiliados", label: "Red de afiliados" },
    ], directLabel: token ? "Afiliados" : "Afíliate" },
    { id: "admin", label: "Administración", items: [
      superAdmin && { to: "/edit_user", label: "Administración" },
      pages?.auditLogs && { to: "/admin/auditoria", label: "Auditoría" },
      pages?.users && { to: "/admin/usuarios", label: "Directorio de usuarios" },
      pages?.coupons && { to: "/admin/cupones", label: "Cupones y beneficios" },
      pages?.certificateRules && { to: "/admin/requisitos-certificacion", label: "Requisitos de certificación" },
      pages?.organizations && { to: "/admin/empresas", label: "Empresas y secciones" },
      superAdmin && { to: "/admin/roles", label: "Roles y permisos" },
    ] },
  ];

  // Validar token
  useEffect(() => {
    const checkToken = async () => {
      if (!token) return;

      await loggedUser((error) => {
        if (![401, 403].includes(error.response?.status) || localStorage.getItem("token") !== token) return;
        localStorage.removeItem("token");
        setUserLogged(null);
        window.__RN_LOGOUT__?.();
      });
    };
    checkToken();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    setMenuOpen(false);
    setActiveGroup(null);
  }, [locationKey, token, role]);

  useEffect(() => {
    const breakpoint = window.matchMedia("(max-width: 960px)");
    const reset = () => { setMenuOpen(false); setActiveGroup(null); };
    breakpoint.addEventListener("change", reset);
    return () => breakpoint.removeEventListener("change", reset);
  }, []);

  useEffect(() => {
    if (!menuOpen && !activeGroup) return;
    const onPointerDown = (event) => {
      if (!headerRef.current?.contains(event.target)) {
        setMenuOpen(false);
        setActiveGroup(null);
      }
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (activeGroup) {
        headerRef.current?.querySelector(".ph-nav-toggle[aria-expanded='true']")?.focus();
        setActiveGroup(null);
      } else {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, activeGroup]);

  const handleLogout = () => {
    if (user) {
      const capitalizeWord = (str) =>
        str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

      const firstName = capitalizeWord(user?.firstName);
      const lastName = capitalizeWord(user?.lastName);

      dispatch(
        showAlert({
          message: `⚠️ Hasta pronto ${firstName} ${lastName}, te esperamos.`,
          alertType: 4,
        })
      );
    }
    localStorage.removeItem("token");
    setUserLogged();
    navigate("/");
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setActiveGroup(null);
  };

  const renderNav = (surface) => navGroups.map(({ id, label, items, directLabel, dropdown }) => {
    const available = items.filter(Boolean);
    const Icon = groupIcons[id];
    const groupIcon = token && <Icon className="ph-group-icon" aria-hidden="true" />;
    if (!available.length) return null;
    if (available.length === 1 && !dropdown) {
      const [item] = available;
      return <Link key={id} to={item.to} onClick={closeMenu}>{groupIcon}{t(directLabel || item.label)}</Link>;
    }

    const groupId = `ph-${surface}-${id}`;
    const open = activeGroup === groupId;
    return (
      <div className="ph-nav-group" key={id}>
        <button
          type="button"
          className="ph-nav-toggle"
          aria-expanded={open}
          aria-controls={groupId}
          onClick={() => setActiveGroup((current) => current === groupId ? null : groupId)}
        >
          {groupIcon}{t(label)} {token ? <LuChevronDown aria-hidden="true" /> : <span aria-hidden="true">▾</span>}
        </button>
        <div className="ph-nav-submenu" id={groupId} hidden={!open}>
          {available.map((item) => (
            <Link key={item.to} to={item.to} onClick={closeMenu} title={item.tooltip ? t(item.tooltip) : undefined}>{t(item.label)}</Link>
          ))}
        </div>
      </div>
    );
  });

  /** AUTH A LA DERECHA (igual LandingPage) */
  const renderAuthRight = () => {
    if (!token) {
      return (
        <>
          <button type="button" className="topbar-link" onClick={() => navigate("/register")}>
            {t("Registrarse")}
          </button>
          <span className="topbar-separator">|</span>
          <button type="button" className="topbar-link" onClick={() => navigate("/login")}>
            {t("Ingresar")}
          </button>
        </>
      );
    }

    return (
      <>
        <Link to="/home?seccion=perfil" aria-label={t("Mi perfil")} onClick={closeMenu}>
          <img
            className="user__icon"
            src="../../../user.png"
            alt=""
          />
        </Link>
        <button
          onClick={() => {
            handleLogout();
            closeMenu();
          }}
          className="logout__button"
        >
          {t("Salir")}
        </button>
      </>
    );
  };

  /** MENÚ MOBILE (igual LandingPage: links + auth dentro) */
  const renderMobileMenu = () => {
    return (
      <div id="ph-mobile-navigation" className={`navbar_mobile_menu ${menuOpen ? "navbar_mobile_menu--open" : ""}`} hidden={!menuOpen}>
        {menuOpen && renderNav("mobile")}
        {/* Auth */}
        <div className="navbar_mobile_divider" />

        {!token ? (
          <div className="navbar_mobile_auth">
            <button type="button" onClick={() => { closeMenu(); navigate("/register"); }}>
              {t("Registrarse")}
            </button>
            <button type="button" onClick={() => { closeMenu(); navigate("/login"); }}>
              {t("Ingresar")}
            </button>
          </div>
        ) : (
          <div className="navbar_mobile_auth">
            <button type="button" onClick={() => { closeMenu(); navigate("/home?seccion=perfil"); }}>
              {t("Mi perfil")}
            </button>
            <button
              type="button"
              className="logout__button"
              onClick={() => {
                handleLogout();
                closeMenu();
              }}
            >
              {t("Salir")}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="header_nav ph-header" ref={headerRef}>
      <nav className="navbar" aria-label={t("Navegación principal")}>
        {/* Logo izquierda (igual Landing) */}
        <img
          src="/images/idrmind_logo_sf.png"
          alt="Logo iDr.Mind"
          className="logo_navbar_ph"
          onClick={() => {
            closeMenu();
            navigate("/");
          }}
        />

        {/* Hamburguesa (mobile) */}
        <button
          type="button"
          ref={menuButtonRef}
          className="menu_icon"
          aria-label={menuOpen ? t("Cerrar menú") : t("Abrir menú")}
          aria-expanded={menuOpen}
          aria-controls="ph-mobile-navigation"
          onClick={() => { if (menuOpen) closeMenu(); else { setActiveGroup(null); setMenuOpen(true); } }}
        >
          {menuOpen ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />}
        </button>

        <div className="navbar_links">{renderNav("desktop")}</div>

        {/* Auth derecha (mismo div que navbar, igual Landing) */}
        <div className="topbar-right">{renderAuthRight()}</div>
        <PreferenceControls />
      </nav>

      {/* Mobile menu */}
      {renderMobileMenu()}
    </header>
  );
};

export default PrincipalHeader;
