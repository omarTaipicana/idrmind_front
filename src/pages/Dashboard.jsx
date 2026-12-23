import { useTranslation } from "../preferences/Preferences";
import CallDashboard from "../components/followups/CallDashboard";
import { LuLayoutDashboard, LuClipboardList, LuCreditCard, LuPhone, LuBrain } from "react-icons/lu";
import ModuleSections from "../components/shared/ModuleSections";
import React, { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  ResponsiveContainer,
  Legend,
} from "recharts";
import "./styles/Dashboard.css";
import { useOutletContext } from "react-router-dom";
import useCrud from "../hooks/useCrud";
import CustomLabel from "../components/Home/CustomLabel";
import PsychometricDashboard from "../components/PsychometricDashboard";

const Dashboard = () => {
  const t = useTranslation();
  const [inscripcionDashboard, getInscipcionDashboard, , , , , isLoading] =
    useCrud();
  const [pagoDashboard, getPagoDashboard, , , , , isLoading2] = useCrud();
  const { pages, permissions } = useOutletContext();
  const has = (code) => pages.principal || permissions.includes(code);
  const canReadEnrollments = has("enrollments.read");
  const canReadPayments = has("payments.read");
  const sections = [
    [canReadEnrollments && canReadPayments, "resumen", LuLayoutDashboard, "Resumen General"],
    [canReadEnrollments, "inscripciones", LuClipboardList, "Inscripciones"],
    [canReadPayments, "pagos", LuCreditCard, "Pagos"],
    [canReadEnrollments, "calificaciones", LuPhone, "Llamadas"],
    [pages.psychometric, "progreso", LuBrain, "Psicométrico"],
  ].filter(([allowed]) => allowed);
  const [selectedSection, setActiveSection] = useState("resumen");
  const activeSection = sections.some(([, key]) => key === selectedSection)
    ? selectedSection
    : sections[0]?.[1];

  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const [verificadoFiltro, setVerificadoFiltro] = useState("todos");
  const [cursoFiltro, setCursoFiltro] = useState("todos");
  const [fechaDesdePagos, setFechaDesdePagos] = useState("");
  const [fechaHastaPagos, setFechaHastaPagos] = useState("");

  const [cursoFiltroInscripciones, setCursoFiltroInscripciones] = useState("todos");
  const [fechaDesdeInscripciones, setFechaDesdeInscripciones] = useState("");
  const [fechaHastaInscripciones, setFechaHastaInscripciones] = useState("");


  useEffect(() => {
    if (!canReadEnrollments || !["resumen", "inscripciones"].includes(activeSection)) return;
    const controller = new AbortController();
    getInscipcionDashboard(
      `/inscripcion_dashboard?desde=${fechaDesdeInscripciones}&hasta=${fechaHastaInscripciones}&curso=${cursoFiltroInscripciones}`,
      { signal: controller.signal }
    );
    return () => controller.abort();
  }, [activeSection, canReadEnrollments, fechaDesdeInscripciones, fechaHastaInscripciones, cursoFiltroInscripciones]);

  useEffect(() => {
    if (!canReadPayments || !["resumen", "pagos"].includes(activeSection)) return;
    const controller = new AbortController();
    getPagoDashboard(
      `/pagos_dashboard?desde=${fechaDesdePagos}&hasta=${fechaHastaPagos}&curso=${cursoFiltro}&verificado=${verificadoFiltro}`,
      { signal: controller.signal }
    );
    return () => controller.abort();
  }, [activeSection, canReadPayments, fechaHastaPagos, fechaDesdePagos, cursoFiltro, verificadoFiltro]);


  const limpiarFiltrosGlobales = () => {
    setFechaDesde("");
    setFechaHasta("");

    setCursoFiltro("todos");
    setVerificadoFiltro("todos");
    setFechaDesdePagos("");
    setFechaHastaPagos("");

    setFechaDesdeInscripciones("");
    setFechaHastaInscripciones("");
    setCursoFiltroInscripciones("");

    setusUarioEdicion("todos");
    setCursoFiltroObservaciones("todos");
    setFechaDesdeObservaciones("");
    setFechaHastaObservaciones("");
  };

  const cursosUnicos = inscripcionDashboard?.inscritosPorCurso?.map((c) => c.curso) || [];


  const renderContent = () => {
    switch (activeSection) {
      case "resumen": {
        const totalInscritosF = inscripcionDashboard?.totalInscritos || 0;
        const totalDepositado = pagoDashboard?.totalPagos || 0;
        const totalCertificados = pagoDashboard?.totalPagosDinstint || 0;

        return (
          <section className="secCard dashCard">
            <div className="secCardHeader">
              <h2 className="secTitle">📋 {t("Resumen General")}</h2>
            </div>

            <div className="secFilters dashFilters">
              <div className="secInputGroup">
                <label className="dashLabel">Desde:</label>
                <input
                  className="secInput"
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => {
                    setFechaDesde(e.target.value);
                    setFechaDesdeInscripciones(e.target.value);
                    setFechaDesdePagos(e.target.value);

                  }}
                />
              </div>

              <div className="secInputGroup">
                <label className="dashLabel">Hasta:</label>
                <input
                  className="secInput"
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => {
                    setFechaHasta(e.target.value);
                    setFechaHastaInscripciones(e.target.value);
                    setFechaHastaPagos(e.target.value);
                  }}
                />
              </div>



              <button
                className="secBtnDanger"
                type="button"
                onClick={limpiarFiltrosGlobales}
              >
                ❌ Eliminar filtros
              </button>
            </div>

            <div className="dashSummaryGrid">
              <div className="dashSummaryCard">
                <h3>{t("Total de inscritos")}</h3>
                <p className="dashBigNumber">{totalInscritosF}</p>
              </div>

              <div className="dashSummaryCard">
                <div className="dashSummary2">
                  <div>
                    <h3>{t("Total depositado")}</h3>
                    <p className="dashBigNumber">
                      ${Number(totalDepositado).toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <h3>{t("Total Certificados")}</h3>
                    <p className="dashBigNumber">{totalCertificados}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case "inscripciones": {
        return (
          <section className="secCard dashCard">
            <div className="secCardHeader">
              <h2 className="secTitle">🧾 {t("Inscripciones")}</h2>
            </div>

            <div className="secFilters dashFilters">
              <div className="secInputGroup">
                <label className="dashLabel">Desde:</label>
                <input
                  className="secInput"
                  type="date"
                  value={fechaDesdeInscripciones}
                  onChange={(e) => setFechaDesdeInscripciones(e.target.value)}
                />
              </div>

              <div className="secInputGroup">
                <label className="dashLabel">Hasta:</label>
                <input
                  className="secInput"
                  type="date"
                  value={fechaHastaInscripciones}
                  onChange={(e) => setFechaHastaInscripciones(e.target.value)}
                />
              </div>

              <div className="secInputGroup">
                <label className="dashLabel">Filtrar por curso:</label>
                <select
                  className="secInput"
                  value={cursoFiltroInscripciones}
                  onChange={(e) => setCursoFiltroInscripciones(e.target.value)}
                >
                  <option value="todos">{t("Todos")}</option>
                  {cursosUnicos.map((curso) => (
                    <option key={curso} value={curso}>
                      {curso}
                    </option>
                  ))}
                </select>
              </div>


              <button
                className="secBtnDanger"
                type="button"
                onClick={limpiarFiltrosGlobales}
              >
                ❌ Eliminar filtros
              </button>
            </div>

            <div className="dashSummaryGrid">
              <div className="dashSummaryCard">
                <h3>{t("Total de inscritos")}</h3>
                <p className="dashBigNumber">
                  {inscripcionDashboard?.totalInscritos ?? 0}
                </p>
              </div>
            </div>



            <div className="dashChartBox">
              <h4 className="dashChartTitle">Franja horaria de inscripción</h4>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={inscripcionDashboard?.inscritosPorFranjaHoraria || []}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {(inscripcionDashboard?.inscritosPorFranjaHoraria || []).map(
                      (entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            [
                              "#0f2a63",
                              "#1b326b",
                              "#ffb703",
                              "#00a8e8",
                              "#1de9b6",
                              "#ff7c43",
                            ][index % 6]
                          }
                        />
                      )
                    )}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>



            <div className="dashChartBox">
              <h4 className="dashChartTitle">Evolutivo diario de inscripciones</h4>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart
                  data={inscripcionDashboard?.inscritosPorDia || []}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="fecha" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="cantidad"
                    stroke="#0f2a63"
                    strokeWidth={2}
                    label={<CustomLabel />}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        );
      }

      case "pagos": {
        const cursosUnicos =
          pagoDashboard?.pagosPorCurso?.map((c) => c.curso) || [];

        const conteoDistMoneda = pagoDashboard?.conteoDistMoneda || [];
        const totalMonedas = pagoDashboard?.totalMonedas || 0;
        const totalDistintivos = pagoDashboard?.totalDistintivos || 0;
        const totalConceptos = pagoDashboard?.totalConceptos || 0;
        const totalPagos = pagoDashboard?.totalPagos || 0;
        const pagosPorGrado = pagoDashboard?.pagosPorGrado || [];
        const pagosPorFecha = pagoDashboard?.pagosPorFecha || [];

        return (
          <section className="secCard dashCard">
            <div className="secCardHeader">
              <h2 className="secTitle">💳 {t("Pagos")}</h2>
            </div>

            <div className="secFilters dashFilters">
              <div className="secInputGroup">
                <label className="dashLabel">Filtrar por curso:</label>
                <select
                  className="secInput"
                  value={cursoFiltro}
                  onChange={(e) => setCursoFiltro(e.target.value)}
                >
                  <option value="todos">{t("Todos")}</option>
                  {cursosUnicos.map((curso) => (
                    <option key={curso} value={curso}>
                      {curso}
                    </option>
                  ))}
                </select>
              </div>

              <div className="secInputGroup">
                <label className="dashLabel">Filtrar por verificación:</label>
                <select
                  className="secInput"
                  value={verificadoFiltro}
                  onChange={(e) => setVerificadoFiltro(e.target.value)}
                >
                  <option value="todos">{t("Todos")}</option>
                  <option value="verificados">Verificados</option>
                  <option value="no_verificados">No Verificados</option>
                </select>
              </div>

              <div className="secInputGroup">
                <label className="dashLabel">Desde:</label>
                <input
                  className="secInput"
                  type="date"
                  value={fechaDesdePagos}
                  onChange={(e) => setFechaDesdePagos(e.target.value)}
                />
              </div>

              <div className="secInputGroup">
                <label className="dashLabel">Hasta:</label>
                <input
                  className="secInput"
                  type="date"
                  value={fechaHastaPagos}
                  onChange={(e) => setFechaHastaPagos(e.target.value)}
                />
              </div>

              <button
                className="secBtnDanger"
                type="button"
                onClick={limpiarFiltrosGlobales}
              >
                ❌ Eliminar filtros
              </button>
            </div>

            <div className="dashSummaryGrid">
              <div className="dashSummaryCard">
                <div className="dashSummary2">
                  <div>
                    <h3>{t("Total depositado")}</h3>
                    <p className="dashBigNumber">${Number(totalPagos).toFixed(2)}</p>
                  </div>
                  <div>
                    <h3>{t("Total Certificados")}</h3>
                    <p className="dashBigNumber">
                      {pagoDashboard?.totalPagosDinstint || 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="dashChartBox">
              <h4 className="dashChartTitle">Pagos con Distintivo vs Moneda</h4>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={conteoDistMoneda}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {conteoDistMoneda.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={["#0f2a63", "#ffb703"][index % 2]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>

              <div className="dashTotalsBox">
                <h4 className="dashChartTitle">Total Recaudado por conceptos</h4>
                <p className="dashBigNumber">${Number(totalConceptos).toFixed(2)}</p>
                <p className="dashHelp">
                  (Moneda: {totalMonedas}, Distintivo: {totalDistintivos})
                </p>
              </div>
            </div>

            <div className="dashChartBox">
              <h4 className="dashChartTitle">Evolutivo diario de pagos</h4>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart
                  data={pagosPorFecha}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="fecha" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#0f2a63"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>


          </section>
        );
      }

      case "calificaciones":
        return <CallDashboard />;

      case "progreso":
        return <PsychometricDashboard canManage={has("psychometric.manage")} canDelete={pages.principal} />;

      default:
        return null;
    }
  };

  return (
    <div className="secPage dashPage">
      {(isLoading || isLoading2) && (
        <div className="dashLoadingNote" aria-hidden="true" />
      )}

      <div className="dashLayout">

        <div className="dashMain">
          <ModuleSections label="Secciones del Dashboard" sections={sections.map(([, id, Icon, title]) => [id, title, Icon])} selected={activeSection} onSelect={setActiveSection} />
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
