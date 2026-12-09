import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";
import { LuSearch, LuPencil, LuHistory, LuShieldCheck, LuFolderOpen } from "react-icons/lu";
import "./styles/UserDirectory.css";

const url = `${import.meta.env.VITE_API_URL}/admin/users`;

export default function UserDirectory() {
  const access = useOutletContext();
  const principal = access.pages.principal;
  const canEdit = principal || access.permissions.includes("users.update");
  const canReadRecord = principal || ["enrollments.read", "payments.read", "certificates.read", "psychometric.read"]
    .some(permission => access.permissions.includes(permission));
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState({search:"", page:1});
  const [data, setData] = useState(null);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setData(null);
    setError("");
    axios.get(url, {...getConfigToken(), params:applied, signal:controller.signal})
      .then(({data}) => { if (!controller.signal.aborted) setData(data); })
      .catch(() => { if (!controller.signal.aborted) setError("No se pudo consultar el directorio."); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [applied]);

  useEffect(() => {
    if (!canEdit) setEdit(null);
  }, [canEdit]);

  function load(search, page) {
    setEdit(null);
    setNotice("");
    setApplied({search,page});
  }

  async function save(event) {
    event.preventDefault();
    if (!canEdit || !edit || saving) return;
    const {id, firstName, lastName, cellular} = edit;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const {data:updated} = await axios.patch(`${url}/${encodeURIComponent(id)}`, {
        firstName,lastName,cellular,
      }, getConfigToken());
      setData(current => current && {...current, users:current.users.map(user => user.id === id ? {...user,...updated} : user)});
      setEdit(null);
      setNotice("Datos de contacto actualizados.");
    } catch (error) {
      setError(error.response?.data?.message || "No se pudo actualizar el usuario.");
    } finally {
      setSaving(false);
    }
  }

  const pages = Math.max(1, Math.ceil((data?.total || 0) / (data?.limit || 25)));

  return <section className="ud-page">
    <header className="ud-heading">
      <h1>Directorio de usuarios</h1>
      <p>Consulta cuentas y administra sus datos de contacto y accesos según tus permisos.</p>
    </header>
    <div className="ud-panel">
      <form className="ud-toolbar" onSubmit={event => { event.preventDefault(); load(search.trim(), 1); }}>
        <label className="ud-search">
          <span className="ud-sr">Buscar usuario</span><LuSearch aria-hidden="true" />
          <input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} placeholder="Nombre, correo o documento" />
        </label>
        <button className="ud-primary" disabled={saving}>Buscar</button>
        {applied.search && <button type="button" disabled={saving} onClick={() => { setSearch(""); load("", 1); }}>Limpiar</button>}
        {data && <span className="ud-count">{data.total} {data.total === 1 ? "usuario" : "usuarios"}</span>}
      </form>
      {error && !edit && <p className="ud-feedback ud-feedback--error" role="alert">{error}</p>}
      {notice && <p className="ud-feedback" role="status">{notice}</p>}
      {busy && <p className="ud-feedback" role="status">Cargando usuarios…</p>}
      {data && data.users.length === 0 && <p className="ud-feedback">No hay cuentas que coincidan con la búsqueda.</p>}
      {data?.users.length > 0 && <>
        <ul className="ud-list" aria-label="Resultados de usuarios">
          <li className="ud-row ud-row--header" aria-hidden="true"><span>Usuario</span><span>Celular</span><span>Estado</span><span>Acciones</span></li>
          {data.users.map(user => <li className="ud-row" key={user.id}>
            <div className="ud-person">
              <span className="ud-initials" aria-hidden="true">{((user.firstName?.trim()[0] || "") + (user.lastName?.trim()[0] || "")).toUpperCase()}</span>
              <div><strong>{user.firstName} {user.lastName}</strong><small>{user.email}</small></div>
            </div>
            <div className="ud-cell"><small className="ud-mobile-label">Celular</small><span>{user.cellular || "—"}</span></div>
            <div className="ud-states">
              <span className={`ud-badge${user.isVerified ? " ud-badge--verified" : ""}`}>{user.isVerified ? "Verificada" : "Sin verificar"}</span>
              {user.protected && <small>Cuenta principal protegida</small>}
            </div>
            <div className="ud-actions">
              {canReadRecord && <Link to={`/admin/usuarios/${user.id}/expediente`}><LuFolderOpen aria-hidden="true" />Ver expediente</Link>}
              {canEdit && !user.protected && <button type="button" disabled={saving} onClick={() => { setError(""); setNotice(""); setEdit({...user,cellular:user.cellular || ""}); }}><LuPencil aria-hidden="true" />Editar contacto</button>}
              {principal && <>
                <Link to={`/admin/roles?usuario=${user.id}`}><LuShieldCheck aria-hidden="true" />Perfiles y excepciones</Link>
                <Link to={`/admin/roles?historial=${user.id}`}><LuHistory aria-hidden="true" />Historial de accesos</Link>
              </>}
              {!canReadRecord && !principal && (!canEdit || user.protected) && <span className="ud-muted">Solo consulta</span>}
            </div>
          </li>)}
        </ul>
        <nav className="ud-pagination" aria-label="Páginas del directorio">
          <button disabled={saving || data.page<=1} onClick={() => load(applied.search,data.page-1)}>Anterior</button>
          <span>Página {data.page} de {pages}</span>
          <button disabled={saving || data.page>=pages} onClick={() => load(applied.search,data.page+1)}>Siguiente</button>
        </nav>
      </>}
    </div>
    {canEdit && edit && <ContactDialog onClose={() => { setEdit(null); setError(""); }} saving={saving}>
      <form onSubmit={save}>
        <h2 id="ud-edit-title">Editar datos de contacto</h2>
        <p>{edit.email}</p>
        {error && <p className="ud-feedback ud-feedback--error" role="alert">{error}</p>}
        <fieldset disabled={saving}>
          <label>Nombres<input required maxLength={100} value={edit.firstName} onChange={event => setEdit({...edit,firstName:event.target.value})} /></label>
          <label>Apellidos<input required maxLength={100} value={edit.lastName} onChange={event => setEdit({...edit,lastName:event.target.value})} /></label>
          <label>Celular<input type="tel" maxLength={30} value={edit.cellular} onChange={event => setEdit({...edit,cellular:event.target.value})} /></label>
          <div className="ud-dialog-actions">
            <button type="button" onClick={() => { setEdit(null); setError(""); }}>Cancelar</button>
            <button className="ud-primary">{saving ? "Guardando…" : "Guardar datos"}</button>
          </div>
        </fieldset>
      </form>
    </ContactDialog>}
  </section>;
}

function ContactDialog({ children, onClose, saving }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="ud-dialog" ref={ref} aria-labelledby="ud-edit-title" onCancel={event => {
    event.preventDefault();
    if (!saving) onClose();
  }}>{children}</dialog>;
}
