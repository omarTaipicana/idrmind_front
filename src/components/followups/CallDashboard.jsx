import { useEffect, useState } from "react";
import { LuPhone } from "react-icons/lu";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import axios from "axios";
import getConfigToken from "../../services/getConfigToken";
import { callError, callRequest, currency, outcomes } from "./callFollowups";
import "./CallFollowups.css";

const empty = { course: "", advisor: "", outcome: "", from: "", to: "" };

function ActivityChart({ title, rows }) {
  return <section className="idr-call-chart"><h3>{title}</h3>
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ left: 0, right: 10, top: 5, bottom: 18 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} minTickGap={16} />
        <YAxis allowDecimals={false} width={32} />
        <Tooltip />
        <Bar dataKey="calls" name="Llamadas" fill="#245185" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </section>;
}

function ConversionTable({ title, rows, showAmounts }) {
  return <section className="idr-call-conversions"><h3>{title}</h3>
    <div className="idr-call-table"><table>
      <thead><tr><th>Nombre</th><th>Llamadas</th><th>Inscripciones</th><th>Conversiones</th><th>Tasa</th>{showAmounts && <th>Monto</th>}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}><th scope="row">{row.name}</th><td>{row.calls}</td><td>{row.contacted}</td><td>{row.conversions}</td><td>{row.rate}%</td>{showAmounts && <td>{currency.format(row.amount)}</td>}</tr>)}</tbody>
    </table></div>
  </section>;
}

export default function CallDashboard() {
  const [filters, setFilters] = useState(empty);
  const [query, setQuery] = useState(empty);
  const [report, setReport] = useState(null);
  const [courses, setCourses] = useState([]);
  const [failure, setFailure] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${import.meta.env.VITE_API_URL}/courses`, { ...getConfigToken(), signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted && Array.isArray(data)) setCourses(data);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setFailure("");
    setLoading(true);
    setReport(null);
    callRequest("/report", {
      params: Object.fromEntries(Object.entries(query).filter(([, value]) => value)),
      signal: controller.signal,
    }).then(data => {
      if (!controller.signal.aborted) setReport(data);
    }).catch(error => {
      if (!controller.signal.aborted) setFailure(callError(error));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [query, refresh]);

  const [advisorOptions, setAdvisorOptions] = useState([]);
  useEffect(() => { if (report) setAdvisorOptions(report.advisorOptions); }, [report]);
  const change = event => setFilters(old => ({ ...old, [event.target.name]: event.target.value }));

  return <section className="secCard dashCard idr-call-report">
    <h2 className="secTitle"><LuPhone aria-hidden="true" /> Seguimiento de llamadas</h2>
    <p>La conversión se atribuye a la primera llamada de cada inscripción. El período filtra la fecha de esa llamada y puede incluir pagos verificados posteriormente.</p>
    <form className="idr-call-filters" onSubmit={event => { event.preventDefault(); setQuery({ ...filters }); }}>
      <label><span id="call-calldashboard-course">Curso</span><select aria-labelledby="call-calldashboard-course" name="course" value={filters.course} onChange={change}>
        <option value="">Todos</option>{courses.map(c => <option key={c.id} value={c.sigla}>{c.nombre || c.sigla}</option>)}
      </select></label>
      <label><span id="call-calldashboard-advisor">Asesor</span><select aria-labelledby="call-calldashboard-advisor" name="advisor" value={filters.advisor} onChange={change}>
        <option value="">Todos</option>{advisorOptions.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>
      <label><span id="call-calldashboard-outcome">Resultado</span><select aria-labelledby="call-calldashboard-outcome" name="outcome" value={filters.outcome} onChange={change}>
        <option value="">Todos</option>{Object.entries(outcomes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Desde<input name="from" type="date" value={filters.from} max={filters.to || undefined} onChange={change} /></label>
      <label>Hasta<input name="to" type="date" value={filters.to} min={filters.from || undefined} onChange={change} /></label>
      <div className="idr-call-actions">
        <button type="submit" className="idr-call-primary">Aplicar filtros</button>
        <button type="button" onClick={() => { setFilters(empty); setQuery({ ...empty }); }}>Limpiar</button>
      </div>
    </form>

    {loading && <p role="status">Consultando llamadas…</p>}
    {failure && <p role="alert">{failure} <button onClick={() => setRefresh(value => value + 1)}>Reintentar</button></p>}
    {report && <>
      <div className="idr-call-metrics">
        <article><span>Llamadas</span><strong>{report.calls}</strong></article>
        <article><span>Inscripciones contactadas</span><strong>{report.contacted}</strong></article>
        <article><span>Conversiones</span><strong>{report.conversions}</strong></article>
        <article><span>Tasa de conversión</span><strong>{report.rate}%</strong></article>
        {report.amount != null && <article><span>Monto atribuido</span><strong>{currency.format(report.amount)}</strong></article>}
      </div>
      {report.calls ? <>
        <div className="idr-call-charts">
          <ActivityChart title="Llamadas por día" rows={report.days} />
          <ActivityChart title="Franjas horarias (Ecuador)" rows={report.hours} />
          <ActivityChart title="Resultados de llamadas" rows={report.outcomes} />
        </div>
        <ConversionTable title="Conversión por asesor" rows={report.advisors} showAmounts={report.amount != null} />
        <ConversionTable title="Conversión por curso" rows={report.courses} showAmounts={report.amount != null} />
      </> : <p>No se encontraron llamadas para estos filtros.</p>}
    </>}
  </section>;
}
