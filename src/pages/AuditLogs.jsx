import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";
import "./RbacAdmin.css";

const modules = {
  payments: "Pagos",
  users: "Usuarios",
  roles: "Roles y permisos",
  certificates: "Certificados",
  psychometric: "Diagnósticos",
  organizations: "Empresas",
  organization_sections: "Secciones de empresa",
};
const permissionModules = {
  ...modules, enrollments: "Inscripciones", courses: "Cursos", affiliates: "Afiliados",
  billing: "Facturación", coupons: "Cupones", reports: "Reportes", settings: "Configuración",
  dashboard: "Dashboard", audit: "Auditoría",
};
const permissionActions = {
  read: "Consultar", create: "Crear", update: "Editar", delete: "Eliminar", manage: "Gestionar",
  validate: "Validar pagos", archive: "Archivar y restaurar", refund: "Gestionar devoluciones",
  assign_roles: "Asignar roles", issue_certificate: "Emitir certificados", issue_diagnosis: "Emitir diagnósticos",
};
function permissionName(code, catalog) {
  const permission = catalog.get(code);
  const [module, action] = code.split(".");
  const generic = permission?.description === `${module} / ${action}`;
  if (permission?.description && !generic) return permission.description;
  return permissionActions[action] ? `${permissionModules[module] || module} · ${permissionActions[action]}` : code;
}

function AssignedRoles({ids, context, catalog}) {
  const roles = new Map((context?.roles || []).map(role=>[role.id,role]));
  return <ul>{ids.map(id=>{
    const role = roles.get(id);
    return <li key={id}>
      <strong>{role?.name || `Rol #${id}`}</strong>
      {role?.name && <details>
        <summary>{role.historical ? "Permisos del rol en ese momento" : "Permisos actuales del rol"}</summary>
        {!role.active && <p>Rol inactivo.</p>}
        {role.permissions?.length > 0 ? <ul>{role.permissions.map(code=><li key={code}>{permissionName(code,catalog)}</li>)}</ul>
          : <p>Sin permisos asignados al rol.</p>}
      </details>}
    </li>;
  })}</ul>;
}

const actions = {
  role_create: "Rol creado",
  role_update: "Rol actualizado",
  user_assignment: "Accesos de usuario actualizados",
  certificate_registered: "Certificado registrado",
  certificate_issued: "Certificado emitido",
  certificate_reissued: "Certificado actualizado",
  certificate_imported: "Certificado importado",
  diagnosis_released: "Resultado de diagnóstico liberado",
  diagnosis_access_renewed: "Acceso a resultado renovado",
  updated: "Pago editado",
  validated: "Pago validado",
  unvalidated: "Validación retirada",
  archived: "Pago archivado",
  restored: "Pago restaurado",
  deleted: "Registro eliminado",
  refund_requested: "Devolución solicitada",
  refund_approve: "Devolución aprobada",
  refund_reject: "Devolución rechazada",
  refund_complete: "Devolución realizada",
};
const fields = {
  name: "Nombre del rol", active: "Rol activo",
  valorDepositado: "Valor depositado", entidad: "Entidad", idDeposito: "Identificador del depósito",
  verificado: "Validado", moneda: "Moneda", distintivo: "Distintivo", observacion: "Observación",
  entregado: "Entregado", confirmacion: "Activo", iva: "IVA", subtotal: "Subtotal",
  porcentajeIva: "Porcentaje de IVA", status: "Estado de la devolución",
};
const sources = {payment:"Pago",coupon:"Cupón",coupon_payment_link:"Cupón desde enlace de pago",institute:"Instituto"};
const grantState = value => value === null ? "Heredado" : value ? "Concedido" : "Denegado";
const format = value => typeof value === "boolean" ? (value ? "Sí" : "No") : value ?? "—";
const date = new Intl.DateTimeFormat("es-EC", {dateStyle:"medium",timeStyle:"short",timeZone:"America/Guayaquil"});

export default function AuditLogs() {
  const [params,setParams] = useSearchParams();
  const module = params.get("module") || "";
  const entityId = params.get("entityId") || "";
  const before = params.get("before") || "";
  const [result,setResult] = useState(null);
  const [error,setError] = useState("");
  const [retry,setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    axios.get(`${import.meta.env.VITE_API_URL}/admin/audit-logs`, {
      ...getConfigToken(), signal:controller.signal,
      params:{module:module||undefined,entityId:entityId||undefined,before:before||undefined},
    }).then(({data}) => { if (!controller.signal.aborted) setResult(data); })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || "No se pudo consultar la auditoría.");
      });
    return () => controller.abort();
  },[module,entityId,before,retry]);

  function filter(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    if (values.get("module")) next.set("module",values.get("module"));
    if (values.get("entityId").trim()) next.set("entityId",values.get("entityId").trim());
    setParams(next);
  }

  function paginate(cursor) {
    const next = new URLSearchParams(params);
    if (cursor) next.set("before",cursor);
    else next.delete("before");
    setParams(next);
  }

  return <section className="rbac-page">
    <h1>{module === "payments" && entityId ? "Historial del pago" : "Auditoría de operaciones"}</h1>
    <form className="rbac-search" key={module + entityId} onSubmit={filter}>
      <label>Módulo<select name="module" defaultValue={module}>
        <option value="">Todos</option>
        {Object.entries(modules).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>ID del registro<input name="entityId" maxLength={36} defaultValue={entityId} /></label>
      <button>Buscar</button>
      {(module||entityId) && <button type="button" onClick={()=>setParams({})}>Limpiar</button>}
    </form>
    <AuditEvents result={result} error={error} onRetry={() => setRetry(value=>value+1)} />
    <nav aria-label="Páginas de auditoría">
      {before && <button onClick={()=>paginate(null)}>Más recientes</button>}
      {result?.next && <button onClick={()=>paginate(result.next)}>Más antiguas</button>}
    </nav>
  </section>;
}


function AuditEvents({ result, error, onRetry }) {
  const catalog = new Map((result?.permissions || []).map(permission => [permission.code, permission]));
  return error ? <><p role="alert">{error}</p><button type="button" onClick={onRetry}>Reintentar</button></> :
      !result ? <p role="status">Cargando auditoría…</p> :
      !result.entries.length ? <p>Sin acciones registradas para estos filtros.</p> :
      result.entries.map(event => {
        const details = event.details || {};
        return <article key={event.id} className="rbac-group">
          <h2>{actions[event.action] || event.action}</h2>
          <p><strong>Realizado por:</strong> {event.actor_name || event.actor_id} · {date.format(new Date(event.created_at))}</p>
          {event.action === "user_assignment" && <p><strong>Usuario afectado:</strong> {event.context?.targetName || details.targetName || "Nombre no disponible"}</p>}
          <details><summary>{modules[event.module] || event.module} · Datos de referencia</summary>
            <p>Registro: <code>{event.entity_id}</code></p>
          </details>
          {details.amountCents !== undefined && <p>Importe de devolución: USD {(details.amountCents/100).toFixed(2)}</p>}
          {details.amount !== undefined && <p>Valor depositado: {format(details.amount)}</p>}
          {details.refundId && <p>Devolución: <code>{details.refundId}</code></p>}
          {details.organizationId && <p>Empresa: <code>{details.organizationId}</code></p>}
          {details.roleName && <p>Rol: {details.roleName}</p>}
          {details.granted?.length > 0 && <><h3>Permisos concedidos</h3><ul>{details.granted.map(code=><li key={code}>{permissionName(code,catalog)}</li>)}</ul></>}
          {details.revoked?.length > 0 && <><h3>Permisos retirados</h3><ul>{details.revoked.map(code=><li key={code}>{permissionName(code,catalog)}</li>)}</ul></>}
          {details.rolesAdded?.length > 0 && <><h3>Roles asignados</h3><AssignedRoles ids={details.rolesAdded} context={event.context} catalog={catalog} /></>}
          {details.rolesRemoved?.length > 0 && <><h3>Roles retirados</h3><AssignedRoles ids={details.rolesRemoved} context={event.context} catalog={catalog} /></>}
          {details.exceptions?.length > 0 && <><h3>Permisos individuales modificados</h3><ul>{details.exceptions.map(change =>
            <li key={change.code}>{permissionName(change.code,catalog)}: {grantState(change.before)} → {grantState(change.after)}</li>
          )}</ul></>}
          {event.action === "user_assignment" && !details.rolesAdded?.length && !details.rolesRemoved?.length && !details.exceptions?.length &&
            <p>Se guardó la asignación sin cambios registrados.</p>}
          {details.type && <p>Tipo: {details.type}</p>}
          {details.source && <p>Origen: {sources[details.source] || details.source}</p>}
          {details.paymentId && <p>Pago asociado: <code>{details.paymentId}</code></p>}
          {details.courseId && <p>Curso: <code>{details.courseId}</code></p>}
          {details.jobId && <p>Importación: <code>{details.jobId}</code></p>}
          {details.changes && <ul>{Object.entries(details.changes).map(([field,change])=>
            <li key={field}>{fields[field] || field}: {change.redacted ? "Modificado" : `${format(change.before)} → ${format(change.after)}`}</li>
          )}</ul>}
        </article>;
      });
}

export function PaymentHistoryDialog({ paymentId, onClose }) {
  const dialog = useRef(null);
  const [before, setBefore] = useState("");
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    axios.get(`${import.meta.env.VITE_API_URL}/admin/audit-logs`, {
      ...getConfigToken(), signal: controller.signal,
      params: { module: "payments", entityId: paymentId, before: before || undefined },
    }).then(({ data }) => {
      if (!controller.signal.aborted) setResult(data);
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || "No se pudo consultar el historial del pago.");
    });
    return () => controller.abort();
  }, [paymentId, before, retry]);

  return <dialog className="idr-payment-history" ref={dialog} aria-labelledby="idr-payment-history-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header>
      <h2 id="idr-payment-history-title">Historial del pago</h2>
      <button type="button" aria-label="Cerrar historial" onClick={onClose}>×</button>
    </header>
    <div className="idr-payment-history__body">
      <AuditEvents result={result} error={error} onRetry={() => setRetry(value => value + 1)} />
    </div>
    <footer>
      {before && <button type="button" onClick={() => setBefore("")}>Más recientes</button>}
      {result?.next && <button type="button" onClick={() => setBefore(result.next)}>Más antiguas</button>}
      <button type="button" className="idr-history-dismiss" onClick={onClose}>Cerrar</button>
    </footer>
  </dialog>;
}
