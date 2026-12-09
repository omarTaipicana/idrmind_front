import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";
import "./styles/UserDirectory.css";
import "./styles/ParticipantRecord.css";

const dateFormat = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeZone: "America/Guayaquil" });
const currency = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
const date = value => value ? dateFormat.format(new Date(value)) : "—";
const isYes = value => ["true", "1", "si", "sí", "entregado"].includes(String(value).toLowerCase());
const diagnosticStates = {
  pendiente_pago: "Pendiente de pago",
  pago_validado: "Pago validado",
  habilitada: "Habilitado",
  en_progreso: "En curso",
  completada: "Completado",
  anulada: "Anulado",
};
const certificateTypes = { cert_emp: "Empresarial", cert_mdt: "MDT", cert_int: "Internacional" };

const sectionViews = {
  enrollments: {
    title: "Inscripciones",
    columns: ["Curso", "Registro", "Aceptación", "Aprobación para certificado"],
    cells: item => [item.course, date(item.createdAt), isYes(item.aceptacion) ? "Aceptada" : "Sin aceptación",
      item.approvedAt ? `Aprobada el ${date(item.approvedAt)} · Curso v${item.courseRuleVersion} · Aula v${item.activityRuleVersion}` : "—"],
  },
  payments: {
    title: "Pagos",
    columns: ["Curso", "Registro", "Valor depositado", "Validación", "Estado"],
    cells: item => [item.course, date(item.createdAt),
      item.valorDepositado == null ? "—" : currency.format(item.valorDepositado),
      item.verificado ? "Verificado" : "Sin verificar", item.confirmacion === false ? "Archivado" : "Activo"],
    actionLabel: "Historial",
    action: item => <Link to={`/admin/auditoria?module=payments&entityId=${encodeURIComponent(item.id)}`}>Ver historial</Link>,
  },
  certificates: {
    title: "Certificados",
    columns: ["Curso", "Emisión", "Tipo", "Entrega"],
    cells: item => [item.course, date(item.createdAt), certificateTypes[item.tipo] || item.tipo || "Empresarial",
      isYes(item.entregado) ? "Entregado" : "Sin entrega registrada"],
    actionLabel: "Documento",
    action: item => item.url && <a href={item.url} target="_blank" rel="noopener noreferrer">Abrir certificado</a>,
  },
  diagnostics: {
    title: "Diagnósticos",
    columns: ["Diagnóstico", "Registro", "Finalización", "Estado", "Resultado"],
    cells: item => [item.name || "Diagnóstico", date(item.createdAt), date(item.fechaFinalizacion),
      diagnosticStates[item.estado] || "Estado desconocido",
      item.estado !== "completada" ? "Aún no disponible" :
        item.resultadoLiberado ? "Liberado" : item.hasResult ? "Pendiente de liberar" : "Pendiente de generar"],
    actionLabel: "Informe",
    action: item => item.estado === "completada" && item.hasResult &&
      <Link to={`/resultado-psicometrico-admin/${encodeURIComponent(item.id)}`}>Ver resultado</Link>,
  },
};

export default function ParticipantRecord() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [request, setRequest] = useState(null);
  const query = params.toString();
  const requestKey = `${id}?${query}`;
  const response = request?.key === requestKey ? request : null;

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${import.meta.env.VITE_API_URL}/admin/users/${encodeURIComponent(id)}/expediente`, {
      ...getConfigToken(), params: new URLSearchParams(query), signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setRequest({ key: requestKey, data });
    }).catch(error => {
      if (controller.signal.aborted) return;
      const messages = { 403: "No tienes permiso para consultar este expediente.", 404: "Usuario no encontrado." };
      setRequest({ key: requestKey, error: messages[error.response?.status] || "No se pudo consultar el expediente." });
    });
    return () => controller.abort();
  }, [id, query, requestKey]);

  const { participant, sections, canReadAudit } = response?.data || {};

  function changePage(section, page) {
    const next = new URLSearchParams(params);
    next.set(section, String(page));
    setParams(next, { preventScrollReset: true });
  }

  return <section className="ud-page participant-record">
    <header className="ud-heading">
      <Link to="/admin/usuarios">Volver al directorio</Link>
      <h1>Expediente del participante</h1>
      {participant && <div>
        <strong>{participant.firstName} {participant.lastName}</strong>
        <p>{participant.email}</p>
      </div>}
    </header>
    {!response && <p role="status">Cargando expediente…</p>}
    {response?.error && <p className="ud-feedback ud-feedback--error" role="alert">{response.error}</p>}
    {sections && Object.entries(sectionViews).map(([key, view]) => {
      const section = sections[key];
      if (!section) return null;
      const showAction = view.action && (key !== "payments" || canReadAudit);
      return <section className="ud-panel participant-record-section" key={key} aria-labelledby={`record-${key}`}>
        <h2 id={`record-${key}`}>{view.title}</h2>
        {section.items.length ? <div className="participant-record-table">
          <table aria-labelledby={`record-${key}`}>
            <thead><tr>
              {view.columns.map(column => <th key={column} scope="col">{column}</th>)}
              {showAction && <th scope="col">{view.actionLabel}</th>}
            </tr></thead>
            <tbody>{section.items.map(item => <tr key={item.id}>
              {view.cells(item).map((cell, index) => <td key={view.columns[index]}>{cell ?? "—"}</td>)}
              {showAction && <td>{view.action(item) || "—"}</td>}
            </tr>)}</tbody>
          </table>
        </div> : <p>Sin registros en esta página.</p>}
        {(section.hasMore || section.page > 1) && <nav className="ud-pagination" aria-label={`Páginas de ${view.title.toLowerCase()}`}>
          <button disabled={section.page <= 1} onClick={() => changePage(key, section.page - 1)}>Anterior</button>
          <span>Página {section.page}</span>
          <button disabled={!section.hasMore} onClick={() => changePage(key, section.page + 1)}>Siguiente</button>
        </nav>}
      </section>;
    })}
  </section>;
}
