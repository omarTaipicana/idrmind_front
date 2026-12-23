import { useOutletContext } from "react-router-dom";
import CallHistory from "../components/followups/CallHistory";
import { LuSearch, LuClipboardList, LuPhone, LuGraduationCap, LuBrain } from "react-icons/lu";
import ModuleSections from "../components/shared/ModuleSections";
import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useDeferredValue,
} from "react";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";
import { io } from "socket.io-client";
import "./styles/Secretaria.css";
import useCrud from "../hooks/useCrud";
import IsLoading from "../components/shared/isLoading";
import useAuth from "../hooks/useAuth";
import ImportarCertificadosMDT from "../components/secretaria/ImportarCertificadosMDT";
const BASEURL = import.meta.env.VITE_API_URL;


const esDiagnostico = (curso) => curso.tipo === "test_psicotecnico";
const estadoPagoDiagnostico = (curso) => curso.pagado ? "Pagado" : "No pagado";

function DiagnosticoPago({ curso }) {
  return (
    <span className={`secDiagnosticStatus${curso.pagado ? " secDiagnosticStatus--paid" : ""}`}>
      {estadoPagoDiagnostico(curso)}
    </span>
  );
}

// Unificar certificados por persona y curso, conservando cada tipo de documento.
const tipoCertificadoLabel = (tipo) => ({
  cert_emp: "Empresarial", cert_mdt: "MDT", cert_int: "Internacional",
})[tipo] || (tipo ? String(tipo).replace(/^cert_/, "").toUpperCase() : "Certificado");

const urlCertificado = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = (import.meta.env.VITE_API_URL || import.meta.env.PUBLIC_API_URL || "").replace(/\/+$/, "");
  return base ? `${base}/${String(url).replace(/^\/+/, "")}` : url;
};

const agruparCertificados = (registros) => {
  const grupos = new Map();
  (Array.isArray(registros) ? registros : []).forEach((c) => {
    const key = `${String(c.cedula || c.inscripcionId || c.id)}::${String(c.curso || "").toLowerCase()}`;
    if (!grupos.has(key)) grupos.set(key, { ...c, documentos: [] });
    grupos.get(key).documentos.push(c);
  });
  return Array.from(grupos.values());
};

const Secretaria = () => {
  const access = useOutletContext();
  const canReadCalls = access?.pages?.principal || access?.permissions?.includes("enrollments.read");
  const canWriteCalls = access?.pages?.principal || access?.permissions?.includes("enrollments.update");
  const [callHistory, setCallHistory] = useState(null);

  function callButton(usuario, curso) {
    return canReadCalls && <button type="button" className="idr-call-open" onClick={() => setCallHistory({
      enrollment: curso, participant: [usuario.firstName, usuario.lastName].filter(Boolean).join(" "),
    })}><LuPhone aria-hidden="true" /> Seguimiento</button>;
  }

  const [activeSection, setActiveSection] = useState("inscripciones");
  const [tipoListado, setTipoListado] = useState("curso");
  const esListadoTest = activeSection === "pagos" && tipoListado === "test_psicotecnico";
  const [inputNombre, setInputNombre] = useState("");
  const [inputCedula, setInputCedula] = useState();
  const [cedulaBuscada, setCedulaBuscada] = useState("");
  const [nombreBuscado, setNombreBuscado] = useState("");
  const [filtroPago, setFiltroPago] = useState("");
  const [filtroCertificado, setFiltroCertificado] = useState("");
  const [filtroDetalle, setFiltroDetalle] = useState("");
  const [filtroUltimoAcceso, setFiltroUltimoAcceso] = useState("");
  const [filtroCurso, setFiltroCurso] = useState("");
  const [busquedaTemporal, setBusquedaTemporal] = useState("");
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [ordenFecha, setOrdenFecha] = useState("desc");

  const [cedulaTemporal, setCedulaTemporal] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const [limit, setLimit] = useState(15);
  const [editInscripcionId, setEditInscripcionId] = useState();
  const inputNombreDiferido = useDeferredValue(inputNombre);

  const [cedulaCertificado, setCedulaCertificado] = useState("");
  const [nombreCertificado, setNombreCertificado] = useState("");
  const [sugerenciasCertificados, setSugerenciasCertificados] = useState([]);
  const [certificadosFiltrados, setCertificadosFiltrados] = useState([]);

  // Debajo de tus useState, define:
  const [refreshUsers, setRefreshUsers] = useState(0);

  const [showSuggestions, setShowSuggestions] = useState(true);

  const observacionRef = useRef(null);
  const cedulaRef = useRef();

  const registrosPorPagina = 15;

  const [sugerencias, setSugerencias] = useState([]);

  const PATH_INSCRIPCIONES = "/inscripcion";
  const PATH_COURSES = "/courses";
  const PATH_CERTIFICADOS = "/certificados";

  const [courses, getCourses] = useCrud();
  const [usersAll, setUsersAll] = useState(null);
  const [isLoading, setUsersLoading] = useState(false);
  const [, , , loggedUser, , , , , , , , , , user, setUserLogged] = useAuth();

  const filtrosListado = useMemo(() => ({
    cedula: cedulaBuscada || "",
    search: nombreBuscado || "",
    pagos: filtroPago || "",
    ordenFecha,
    ...(activeSection === "pagos" && { tipoInscripcion: tipoListado }),
    ...(!esListadoTest && {
      notaFinal: filtroDetalle || "",
      acces: filtroUltimoAcceso || "",
      certificado: filtroCertificado || "",
      curso: filtroCurso || "",
    }),
  }), [cedulaBuscada, nombreBuscado, filtroPago, ordenFecha, activeSection, tipoListado,
    esListadoTest, filtroDetalle, filtroUltimoAcceso, filtroCertificado, filtroCurso]);

  function cambiarTipoListado(tipo) {
    if (tipo === tipoListado) return;
    setUsersAll(null);
    setUsersLoading(true);
    setEditInscripcionId(null);
    setPaginaActual(1);
    setFiltroDetalle("");
    setFiltroUltimoAcceso("");
    setFiltroCertificado("");
    setFiltroCurso("");
    setFiltroPago("");
    setTipoListado(tipo);
  }

  const showUserResults = activeSection === "pagos" || (activeSection === "inscripciones" && busquedaRealizada);

  useEffect(() => {
    if (!showUserResults) return;
    const socket = io(BASEURL, { auth: { token: localStorage.getItem("token") } });
    const refresh = () => setRefreshUsers(current => current + 1);
    const events = ["inscripcionActualizada", "inscripcionCreada", "pagoCreado"];
    events.forEach(event => socket.on(event, refresh));
    return () => {
      socket.disconnect();
    };
  }, [showUserResults]);

  useEffect(() => {
    if (!showUserResults) {
      setUsersLoading(false);
      return;
    }
    const controller = new AbortController();
    setUsersLoading(true);
    const timer = setTimeout(() => {
      axios.get(`${BASEURL}/users`, {
        ...getConfigToken(),
        signal: controller.signal,
        params: { ...filtrosListado, page: paginaActual, limit },
      }).then(({ data }) => {
        if (!controller.signal.aborted) setUsersAll(data);
      }).catch(() => {
        if (!controller.signal.aborted) setUsersAll(null);
      }).finally(() => {
        if (!controller.signal.aborted) setUsersLoading(false);
      });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [showUserResults, filtrosListado, paginaActual, limit, refreshUsers]);

  useEffect(() => {
    setPaginaActual(1); // 👈 cada vez que cambian los filtros, resetear a 1
  }, [
    cedulaBuscada,
    nombreBuscado,
    filtroDetalle,
    filtroPago,
    filtroCertificado,
    filtroCurso,
    filtroUltimoAcceso,
  ]);

  const users = usersAll || {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    data: [],
  };

  const [
    ,
    ,
    ,
    ,
    updateInscripciones,
    ,
    isLoadingI,
  ] = useCrud();

  const [certificados, getCertificados] = useCrud();

  useEffect(() => {
    getCourses(PATH_COURSES);
    loggedUser();
  }, []);

  useEffect(() => {
    if (activeSection === "certificados") getCertificados(PATH_CERTIFICADOS);
  }, [activeSection]);

  useEffect(() => {
    const search = inputNombreDiferido.trim();
    if (activeSection !== "inscripciones" || !showSuggestions || search.length < 3) {
      setSugerencias([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      axios.get(`${BASEURL}${PATH_INSCRIPCIONES}`, {
        ...getConfigToken(),
        params: { suggestions: "1", search },
        signal: controller.signal,
      }).then(({ data }) => {
        if (!controller.signal.aborted) setSugerencias(Array.isArray(data) ? data : []);
      }).catch(() => {
        if (!controller.signal.aborted) setSugerencias([]);
      });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeSection, inputNombreDiferido, showSuggestions]);

  const handleSelect = (section) => {
    if (section === activeSection) return;
    setUsersAll(null);
    setUsersLoading(section === "pagos");
    setActiveSection(section);
    limpiarFiltros();
  };


  // ---------------------------------------------------------------------------------------------------------------------

  const limpiarFiltros = () => {
    // cedulaRef.current.value = "";

    setBusquedaTemporal("");
    setCedulaTemporal("");
    setCedulaBuscada("");
    setCedulaBuscada("");
    setNombreBuscado("");
    setInputNombre("");
    setInputCedula("");
    setFiltroPago("");
    setFiltroCertificado("");
    setFiltroCurso("");
    setFiltroDetalle("");
    setFiltroUltimoAcceso("");
    setBusquedaRealizada(false);
    setSugerencias([]);
  };

  // Al seleccionar sugerencia llenamos input y vaciamos sugerencias
  const seleccionarSugerencia = (sug) => {
    setShowSuggestions(false);
    const nombre = `${sug.user?.firstName || ""} ${sug.user?.lastName || ""}`.trim();
    const ci = sug.user?.cI || "";

    // 1) llenar inputs visibles (opcional pero recomendado)
    setInputNombre(nombre);
    setInputCedula(ci);

    // 2) aplicar filtros reales
    setNombreBuscado(nombre);
    setCedulaBuscada(ci);

    // 3) ocultar sugerencias
    setSugerencias([]);

    // 4) ✅ activar resultados (clave)
    setBusquedaRealizada(true);

    // 5) ✅ opcional: reset a página 1
    setPaginaActual(1);
  };



  const handleBuscar = () => {
    setShowSuggestions(false);
    setPaginaActual(1);
    setRefreshUsers(current => current + 1);
    setCedulaBuscada(inputCedula);
    setNombreBuscado(inputNombre);
    setSugerencias([]); // opcionalmente vacía sugerencias
    setBusquedaRealizada(true); // ✅ activamos la visualización de resultados
  };

  const totalPaginas = Math.ceil((users?.total || 0) / registrosPorPagina);

  const iniciarEdicion = (inscripcion) => {
    setEditInscripcionId(inscripcion.id);
  };

  const cancelarEdicion = () => {
    setEditInscripcionId();
  };

  const guardarEdicion = async (inscripcionId) => {
    const nuevaObservacion = observacionRef.current?.value.trim() || "";

    try {
      await updateInscripciones(PATH_INSCRIPCIONES, inscripcionId, {
        observacion: nuevaObservacion,
        usuarioEdicion: user.email,
      });
      setRefreshUsers(current => current + 1);
      cancelarEdicion();
    } catch (error) {
      alert("Error al guardar los cambios.");
    } finally {
    }
  };
  // ----------------------------------------------------------------------------------------------------
  const handleBuscarCertificados = () => {
    const resultados = (Array.isArray(certificados) ? certificados : []).filter((c) => {
      const matchCedula =
        cedulaCertificado.trim() !== "" &&
        c.cedula.includes(cedulaCertificado.trim());

      const matchNombre =
        nombreCertificado.trim() !== "" &&
        `${c.nombres} ${c.apellidos}`
          .toLowerCase()
          .includes(nombreCertificado.toLowerCase());

      return matchCedula || matchNombre;
    });

    setCertificadosFiltrados(agruparCertificados(resultados));
  };

  // Limpiar filtros
  const limpiarFiltrosCertificados = () => {
    setCedulaCertificado("");
    setNombreCertificado("");
    setFiltroCurso("");
    setCertificadosFiltrados([]);
    setSugerenciasCertificados([]);
  };








  const limpiarTextoCsv = (valor) => {
    if (valor === null || valor === undefined) return "";
    return `"${String(valor).replace(/"/g, '""')}"`;
  };

  const formatearCalificacion = (valor) => {
    if (valor === null || valor === undefined || valor === "") return "";

    const numero = Number(valor);

    if (Number.isNaN(numero)) return valor;

    return numero.toFixed(2).replace(".", ",");
  };

  const descargarMatrizListado = async () => {
    try {
      const params = new URLSearchParams({ ...filtrosListado, page: "1", limit: String(users.total) });

      const res = await fetch(`${BASEURL}/users?${params.toString()}`, getConfigToken());
      if (!res.ok) throw new Error("El servidor no pudo preparar el reporte.");
      const data = await res.json();

      const filas = [];
      const columnasGrades = new Set();

      data?.data?.forEach((usuario) => {
        const cursos = usuario.courses || [];

        cursos.forEach((curso) => {
          const grades = curso.grades || {};
          Object.keys(grades).forEach((key) => {
            if (
              key !== "Tiempo Actividad Minutos" &&
              key !== "Tiempo Zoom Minutos" &&
              key !== "Tiempo Total Minutos" &&
              key !== "Tiempo Actividad Curso" &&
              key !== "Tiempo Zoom" &&
              key !== "Tiempo Total Curso"
            ) {
              columnasGrades.add(key);
            }
          });
        });
      });

      const columnasCalificaciones = Array.from(columnasGrades);

      data?.data?.forEach((usuario) => {
        const cursos = usuario.courses || [];

        if (cursos.length === 0) {
          const filaSinCurso = {

            fecha: new Date(usuario.createdAt).toLocaleDateString("es-EC"),
            cedula: usuario.cI,
            email: usuario.email,
            nombre: `${usuario.firstName || ""} ${usuario.lastName || ""}`.trim(),
            celular: usuario.cellular,
            curso: "Sin inscripciones",
            matriculado: "",
            accesoMoodle: "",
            tiempoAula: "",
            tiempoZoom: "",
            tiempoTotal: "",
            pagos: "",
            certificado: "",
            observacion: "",
          };

          columnasCalificaciones.forEach((col) => {
            filaSinCurso[col] = "";
          });

          filas.push(filaSinCurso);
          return;
        }

        cursos.forEach((curso) => {
          const grades = curso.grades || {};
          const diagnostico = esDiagnostico(curso);

          const fila = {
            fecha: new Date(usuario.createdAt).toLocaleDateString("es-EC"),
            cedula: usuario.cI,
            email: usuario.email,
            nombre: `${usuario.firstName || ""} ${usuario.lastName || ""}`.trim(),
            celular: usuario.cellular,
            curso: curso.fullname,
            matriculado: diagnostico ? "" : curso.matriculado ? "Sí" : "No",
            accesoMoodle: diagnostico ? "" : curso.acces ? "Sí" : "No",
            tiempoAula: diagnostico ? "" : (grades["Tiempo Actividad Curso"] || "00:00:00"),
            tiempoZoom: diagnostico ? "" : (grades["Tiempo Zoom"] || "00:00:00"),
            tiempoTotal: diagnostico ? "" : (grades["Tiempo Total Curso"] || "00:00:00"),
            pagos: diagnostico ? estadoPagoDiagnostico(curso) : curso.pagos?.length
              ? curso.pagos
                .map((p, i) => `Pago ${i + 1}: ${p.pagoUrl || ""}`)
                .join(" | ")
              : "",
            certificado: curso.certificado?.url || "",
            observacion: curso.observacion || "",
          };

          columnasCalificaciones.forEach((col) => {
            fila[col] =
              grades[col] !== null && grades[col] !== undefined
                ? formatearCalificacion(grades[col])
                : "";
          });

          filas.push(fila);
        });


      });


      const encabezados = [
        "Fecha",
        "Cédula",
        "Email",
        "Nombre",
        "Celular",
        esListadoTest ? "Test" : "Curso",
        ...(esListadoTest ? ["Estado de pago"] : [
        ...columnasCalificaciones,
        "Matriculado",
        "Ingresa a Moodle",
        "Tiempo Aula",
        "Tiempo Zoom",
        "Tiempo Total",
        "Pagos",
        "Certificado",
        "Observación",
        ]),
      ];

      const cuerpo = filas.map((f) =>
        [
          f.fecha,
          f.cedula,
          f.email,
          f.nombre,
          f.celular,
          f.curso,
          ...(esListadoTest ? [f.pagos] : [
          ...columnasCalificaciones.map((col) => f[col]),
          f.matriculado,
          f.accesoMoodle,
          f.tiempoAula,
          f.tiempoZoom,
          f.tiempoTotal,
          f.pagos,
          f.certificado,
          f.observacion,
          ]),
        ]
          .map(limpiarTextoCsv)
          .join(";")
      );

      const csv = [encabezados.join(";"), ...cuerpo].join("\n");

      const blob = new Blob(["\ufeff" + csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;


      const ahora = new Date();

      const fechaHora =
        `${ahora.getFullYear()}-` +
        `${String(ahora.getMonth() + 1).padStart(2, "0")}-` +
        `${String(ahora.getDate()).padStart(2, "0")}_` +
        `${String(ahora.getHours()).padStart(2, "0")}-` +
        `${String(ahora.getMinutes()).padStart(2, "0")}-` +
        `${String(ahora.getSeconds()).padStart(2, "0")}`;

      link.download = `listado_${esListadoTest ? "test" : "cursos"}_${fechaHora}.csv`;




      link.click();

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      alert("No se pudo descargar la matriz.");
    }
  };













  // Autocompletar nombres
  useEffect(() => {
    if (nombreCertificado.trim() === "") {
      setSugerenciasCertificados([]);
      return;
    }
    const sugerencias = (Array.isArray(certificados) ? certificados : []).filter((c) =>
      `${c.nombres} ${c.apellidos}`
        .toLowerCase()
        .includes(nombreCertificado.toLowerCase())
    );
    setSugerenciasCertificados(agruparCertificados(sugerencias).slice(0, 5)); // participantes únicos
  }, [nombreCertificado, certificados]);

  // Seleccionar sugerencia
  const seleccionarSugerenciaCertificado = (sug) => {
    setNombreCertificado(`${sug.nombres} ${sug.apellidos}`);
    setCedulaCertificado(sug.cedula);
    setSugerenciasCertificados([]);
    setCertificadosFiltrados(agruparCertificados((Array.isArray(certificados) ? certificados : []).filter((c) => c.cedula === sug.cedula)));
  };

  return (
    <div className="secPage">
      {(isLoadingI || (isLoading && busquedaRealizada)) && <IsLoading />}

      {callHistory && <CallHistory key={callHistory.enrollment.id} {...callHistory}
        canWrite={canWriteCalls} onClose={() => setCallHistory(null)} />}
      <div className="secretaria_container secShell">

        <div className="secretaria_content secContent">
          <ModuleSections label="Secciones de Secretaría" sections={[["inscripciones", "Buscador", LuSearch], ["pagos", "Listado", LuClipboardList], ["certificados", "Certificados", LuGraduationCap]]} selected={activeSection} onSelect={handleSelect} />
          {/* ===================== INSCRIPCIONES ===================== */}
          {activeSection === "inscripciones" && (
            <section className="secCard">
              <div className="secCardHeader">
                <h2 className="secTitle">🔎 Buscador</h2>
              </div>

              <div className="inputs_busqueda secFilters">
                <div className="input_group secInputGroup">
                  <input
                    type="text"
                    className="buscador_input secInput"
                    placeholder="🔍 Buscar por cédula"
                    value={inputCedula}
                    onChange={(e) => setInputCedula(e.target.value)}
                  />
                </div>

                <div className="input_group secInputGroup">
                  <input
                    type="text"
                    className="buscador_input secInput"
                    placeholder="🔍 Buscar por nombres y apellidos"
                    value={inputNombre}
                    onChange={(e) => {
                      setShowSuggestions(true);
                      setInputNombre(e.target.value);
                    }}
                    autoComplete="off"
                  />

                  {sugerencias.length > 0 && (
                    <ul className="sugerencias_lista secSuggest" role="listbox">
                      {sugerencias.map((sug) => (
                        <li
                          key={sug.user.cI}
                          onClick={() => seleccionarSugerencia(sug)}
                          className="sugerencia_item secSuggestItem"
                          role="option"
                        >
                          {sug.user?.firstName} {sug.user?.lastName} — {sug.user?.cI}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button className="btn_buscar secBtnPrimary" onClick={handleBuscar}>
                  🔍 Buscar
                </button>

                <button className="btn_limpiar_filtros secBtnDanger" onClick={limpiarFiltros}>
                  ❌ Borrar filtros
                </button>
              </div>

              {/* Resultados */}
              {busquedaRealizada && !isLoading ? (
                users.total > 0 ? (
                  users?.data?.map((i) => (
                    <div key={i.id} className="grid_dos_columnas secGrid2">
                      <div className="card_inscripcion secCardInner">
                        <h3>
                          {i.firstName} {i.lastName}
                        </h3>
                        <p>
                          <strong>Cédula:</strong> {i.cI}
                        </p>
                        <p>
                          <strong>Celular:</strong> {i.cellular}
                        </p>
                        <p>
                          <strong>Subsistema:</strong> {i.subsistema}
                        </p>

                        <p>
                          <strong>Email:</strong> {i.email}
                        </p>

                        <article>
                          <strong>Cursos Inscrito:</strong> <br />
                          {i.courses && i.courses.length > 0
                            ? i.courses.map((curso) => esDiagnostico(curso) ? (
                              <div key={curso.id} className="curso_detalle secDiagnosticCard">
                                <h4 className="secDiagnosticLabel"><LuBrain aria-hidden="true" /> {curso.fullname}</h4>
                                <p><DiagnosticoPago curso={curso} /></p>
                                {callButton(i, curso)}
                              </div>
                            ) : (
                              <div key={curso.id} style={{ marginBottom: "8px" }}>
                                <hr />
                                <span>✅ {curso.fullname}</span>
                                <br />
                                <span>
                                  <strong>Fecha de inscripción:</strong>{" "}
                                  {curso.createdAt
                                    ? new Date(curso.createdAt)
                                      .toLocaleString("es-EC", {
                                        year: "numeric",
                                        month: "2-digit",
                                        day: "2-digit",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        second: "2-digit",
                                        hour12: false,
                                        timeZone: "America/Guayaquil",
                                      })
                                      .replace(",", "")
                                    : "No encontrado"}
                                </span>
                                <br />
                                <span>
                                  <strong>Matricula:</strong>{" "}
                                  {curso.matriculado
                                    ? "Matriculado en Moodle"
                                    : "Aun no registra matricula"}
                                </span>
                                <br />
                                <span>
                                  <strong>Calificación:</strong>{" "}
                                  {curso.grades["Nota Final"]}
                                </span>
                                <hr />
                              </div>
                            ))
                            : "No encontrado"}
                        </article>
                      </div>

                      <div className="card_cursos_inscripcion secCardInner">
                        {i.courses && i.courses.length > 0 ? (
                          i.courses.filter((curso) => !esDiagnostico(curso)).map((curso) => (
                            <div key={curso.id} className="curso_detalle">
                              <h4>📚 {curso.fullname}</h4>
                              {callButton(i, curso)}

                              <div className="card_pagos_inscripcion secPaymentsCard">
                                <h4>💳 Pagos relacionados</h4>
                                {curso.pagos && curso.pagos.length > 0 ? (
                                  curso.pagos.map((pago, idx) => (
                                    <div key={pago.id} className="pago_detalle">
                                      <p>
                                        <strong>Pago #{idx + 1}</strong>
                                      </p>
                                      <p>Monto: ${pago.valorDepositado}</p>
                                      {pago.moneda && <p>💰 Incluye moneda</p>}
                                      {pago.distintivo && <p>🎖️ Incluye distintivo</p>}
                                      <p>
                                        Estado:{" "}
                                        {pago.verificado ? "✅ Verificado" : "⏳ Por verificar"}
                                      </p>

                                      {pago.pagoUrl && (
                                        <a
                                          className="btn_ver_comprobante secBtnLink"
                                          href={pago.pagoUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                        >
                                          Ver comprobante <span>➜</span>
                                        </a>
                                      )}
                                      <hr />
                                    </div>
                                  ))
                                ) : (
                                  <p className="secMuted">Sin pagos registrados.</p>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="secMuted">No hay cursos registrados.</p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="mensaje_sin_resultados secEmpty">
                    🔍 No se encontraron resultados para esta búsqueda.
                  </p>
                )
              ) : (
                <p className="mensaje_sin_resultados secEmpty">
                  ✍️ Por favor, ingrese un criterio de búsqueda para comenzar.
                </p>
              )}
            </section>
          )}

          {/* ===================== PAGOS ===================== */}
          {activeSection === "pagos" && (
            <section className="secCard">
              <div className="secCardHeader">
                <h2 className="secTitle">📄 Listado</h2>
              </div>

              <div className="sec-list-mode" role="group" aria-label="Tipo de listado">
                <button type="button" aria-pressed={tipoListado === "curso"} onClick={() => cambiarTipoListado("curso")}>
                  <LuGraduationCap aria-hidden="true" /> Cursos
                </button>
                <button type="button" aria-pressed={esListadoTest} onClick={() => cambiarTipoListado("test_psicotecnico")}>
                  <LuBrain aria-hidden="true" /> Test
                </button>
              </div>

              <div className="inputs_busqueda secFilters">
                <div className="input_group secInputGroup">
                  <input
                    type="text"
                    placeholder="Buscar por cédula..."
                    value={cedulaTemporal}
                    onChange={(e) => setCedulaTemporal(e.target.value)}
                    className="buscador_input secInput"
                  />
                </div>

                <div className="input_group secInputGroup">
                  <input
                    type="text"
                    placeholder="Buscar por nombre..."
                    value={busquedaTemporal}
                    onChange={(e) => setBusquedaTemporal(e.target.value)}
                    className="buscador_input secInput"
                  />
                </div>

                {!esListadoTest && <div className="input_group secInputGroup">
                  <select
                    value={filtroDetalle}
                    onChange={(e) => setFiltroDetalle(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">Aprobación</option>
                    <option value="true">Aprobado</option>
                    <option value="false">No aprobado</option>
                  </select>
                </div>}

                {!esListadoTest && <div className="input_group secInputGroup">
                  <select
                    value={filtroUltimoAcceso}
                    onChange={(e) => setFiltroUltimoAcceso(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">Acceso a Moodle</option>
                    <option value="true">Accede</option>
                    <option value="false">No Accede</option>
                  </select>
                </div>}

                <div className="input_group secInputGroup">
                  <select
                    value={filtroPago}
                    onChange={(e) => setFiltroPago(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">Pagos</option>
                    <option value="true">Con pago</option>
                    <option value="false">Sin pago</option>
                  </select>
                </div>

                {!esListadoTest && <div className="input_group secInputGroup">
                  <select
                    value={filtroCertificado}
                    onChange={(e) => setFiltroCertificado(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">Certificados</option>
                    <option value="true">Con certificado</option>
                    <option value="false">Sin certificado</option>
                  </select>
                </div>}

                {!esListadoTest && <div className="input_group secInputGroup">
                  <select
                    value={filtroCurso}
                    onChange={(e) => setFiltroCurso(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">Todos los cursos</option>
                    {courses?.filter(c => c.tipo !== "test_psicotecnico").map((c) => (
                      <option key={c.id} value={c.sigla}>
                        {c.sigla}
                      </option>
                    ))}
                  </select>
                </div>}

                <div className="input_group secInputGroup">
                  <button
                    className="btn_buscar secBtnPrimary"
                    onClick={() => {
                      setNombreBuscado(busquedaTemporal);
                      setCedulaBuscada(cedulaTemporal);
                    }}
                  >
                    🔍 Buscar
                  </button>
                </div>

                <div className="input_group secInputGroup">
                  <button
                    className="btn_limpiar_filtros secBtnDanger"
                    onClick={() => {
                      setBusquedaTemporal("");
                      setCedulaTemporal("");
                      setCedulaBuscada("");
                      setNombreBuscado("");
                      setFiltroPago("");
                      setFiltroCertificado("");
                      setFiltroCurso("");
                      setFiltroDetalle("");
                      setFiltroUltimoAcceso("");
                    }}
                  >
                    ❌ Limpiar filtros
                  </button>
                </div>


                <div className="input_group secInputGroup">
                  <button
                    className="btn_buscar secBtnPrimary"
                    onClick={descargarMatrizListado}
                    disabled={isLoading || !users.total}
                  >
                    📥 Descargar Reporte
                  </button>
                </div>
              </div>

              <div className="paginacion secPagination">
                <div className="paginacion-flechas izquierda">
                  <button
                    onClick={() => {
                      setPaginaActual(1);
                    }}
                    disabled={paginaActual === 1}
                  >
                    «
                  </button>
                  <button
                    onClick={() => {
                      const prev = Math.max(paginaActual - 1, 1);
                      setPaginaActual(prev);
                    }}
                    disabled={paginaActual === 1}
                  >
                    ‹
                  </button>
                </div>

                <div className="paginacion-numeros">
                  {Array.from({ length: totalPaginas }, (_, i) => i + 1)
                    .filter(
                      (n) =>
                        n === 1 ||
                        n === totalPaginas ||
                        (n >= paginaActual - 2 && n <= paginaActual + 2)
                    )
                    .map((n, idx, arr) => (
                      <React.Fragment key={n}>
                        {idx > 0 && n - arr[idx - 1] > 1 && (
                          <span className="puntos">...</span>
                        )}
                        <button
                          onClick={() => {
                            setPaginaActual(n);
                          }}
                          className={paginaActual === n ? "pagina-actual" : ""}
                        >
                          {n}
                        </button>
                      </React.Fragment>
                    ))}
                </div>

                <div className="paginacion-flechas derecha">
                  <button
                    onClick={() => {
                      const next = Math.min(paginaActual + 1, totalPaginas);
                      setPaginaActual(next);
                    }}
                    disabled={paginaActual === totalPaginas}
                  >
                    ›
                  </button>
                  <button
                    onClick={() => {
                      setPaginaActual(totalPaginas);
                    }}
                    disabled={paginaActual === totalPaginas}
                  >
                    »
                  </button>
                </div>
              </div>

              <div className="numero-registros secCount">
                Número de registros: {users?.total} / Página {paginaActual} de{" "}
                {totalPaginas}
              </div>

              <div className="contenedor-tabla-pagos secTableWrap" role="region" aria-label={esListadoTest ? "Listado de test" : "Listado de cursos"} tabIndex={0}>
                <table className={`tabla-pagos secTable idr-polished-table${esListadoTest ? " sec-table-test" : ""}`}>
                  <thead>
                    <tr>
                      <th
                        onClick={() => {
                          setOrdenFecha((prev) => (prev === "desc" ? "asc" : "desc"));
                          setPaginaActual(1);
                        }}
                        style={{ cursor: "pointer", userSelect: "none" }}
                        title="Ordenar por fecha"
                      >
                        Fecha {ordenFecha === "desc" ? "⬇️" : "⬆️"}
                      </th>
                      <th>Cédula</th>
                      <th>Email</th>
                      <th className="col-curso">Nombre</th>
                      <th className="col-curso">Celular</th>
                      <th className="col-curso">{esListadoTest ? "Test" : "Curso"}</th>
                      {!esListadoTest && <>
                        <th>Calificación</th>
                        <th>Matriculado</th>
                        <th>Actividad en Moodle</th>
                      </>}
                      <th>{esListadoTest ? "Estado de pago" : "Pagos"}</th>
                      {!esListadoTest && <><th>Certificado</th><th>Observación</th></>}
                      <th>Acción</th>
                    </tr>
                  </thead>

                  <tbody>
                    {!isLoading && !users.total && <tr><td colSpan={esListadoTest ? 8 : 13}>
                      No se encontraron {esListadoTest ? "test" : "cursos"} con estos filtros.
                    </td></tr>}
                    {users?.data?.map((usuario) => {
                      const cursos = usuario.courses || [];

                      if (cursos.length === 0) {
                        return (
                          <tr key={usuario.id}>

                            <td >
                              {new Date(usuario.createdAt).toLocaleDateString("es-EC")}
                            </td>
                            <td>{usuario.cI}</td>
                            <td>{usuario.email}</td>

                            <td className="col-curso">
                              {usuario.firstName} {usuario.lastName}
                            </td>



                            <td >
                              {(() => {
                                const celular = String(
                                  usuario.cellular || "",
                                ).replace(/\D/g, "");

                                if (!celular || celular.length < 9) {
                                  return usuario.cellular || "";
                                }

                                const numeroWhatsapp = celular.startsWith("0")
                                  ? `593${celular.slice(1)}`
                                  : celular.startsWith("593")
                                    ? celular
                                    : `593${celular}`;

                                return (
                                  <a
                                    href={`https://wa.me/${numeroWhatsapp}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      color: "#0b66c3",
                                      fontWeight: 700,
                                      textDecoration: "underline",
                                    }}
                                  >
                                    {usuario.cellular}
                                  </a>
                                );
                              })()}
                            </td>


                            <td colSpan={esListadoTest ? 3 : 8} style={{ textAlign: "center" }}>
                              Sin inscripciones
                            </td>
                          </tr>
                        );
                      }

                      return cursos.map((curso, idx) => (
                        <tr key={`${usuario.id}-${curso.id}`} className={esDiagnostico(curso) ? "secDiagnosticRow" : undefined}>
                          {idx === 0 && (
                            <>
                              <td rowSpan={cursos.length}>
                                {new Date(usuario.createdAt).toLocaleDateString("es-EC")}
                              </td>
                              <td rowSpan={cursos.length}>{usuario.cI}</td>

                              <td
                                className="col-curso email-copy"
                                rowSpan={cursos.length}
                                title="Clic para copiar el correo"
                                onClick={() => {
                                  navigator.clipboard.writeText(usuario.email);
                                  alert("📋 Correo copiado al portapapeles");
                                }}
                              >
                                {usuario.email}
                              </td>


                              <td
                                className="col-curso"
                                rowSpan={cursos.length}
                                title={`${usuario.firstName} ${usuario.lastName}`}
                              >
                                {usuario.firstName} {usuario.lastName}
                              </td>


                              <td rowSpan={cursos.length}>
                                {(() => {
                                  const celular = String(
                                    usuario.cellular || "",
                                  ).replace(/\D/g, "");

                                  if (!celular || celular.length < 9) {
                                    return usuario.cellular || "";
                                  }

                                  const numeroWhatsapp = celular.startsWith("0")
                                    ? `593${celular.slice(1)}`
                                    : celular.startsWith("593")
                                      ? celular
                                      : `593${celular}`;

                                  return (
                                    <a
                                      href={`https://wa.me/${numeroWhatsapp}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        color: "#0b66c3",
                                        fontWeight: 700,
                                        textDecoration: "underline",
                                      }}
                                    >
                                      {usuario.cellular}
                                    </a>
                                  );
                                })()}
                              </td>
                            </>
                          )}


                          {esDiagnostico(curso) ? (
                            <>
                              <td className="secDiagnosticCell">
                                <div>{curso.fullname}</div>
                              </td>
                              <td className="secDiagnosticCell"><DiagnosticoPago curso={curso} /></td>
                            </>
                          ) : (
                            <>
                          <td
                            className="col-curso"
                            title={curso.fullname}
                          >
                            {curso.fullname}
                          </td>



                          <td>{curso.moodleAvailable === false ? "Datos no disponibles" : curso.grades?.["Nota Final"] ?? "Sin calificación"}</td>


                          <td>{curso.moodleAvailable === false ? "—" : curso.matriculado ? "✅" : "❌"}</td>


                          <td className="vpTdTiempo">
                            {curso.moodleAvailable === false ? "Datos no disponibles" : curso.acces ? (
                              <>
                                <div>
                                  <strong>📚 Aula:</strong>{" "}
                                  {curso.grades?.["Tiempo Actividad Curso"] || "00:00:00"}
                                </div>

                                <div>
                                  <strong>🎥 Zoom:</strong>{" "}
                                  {curso.grades?.["Tiempo Zoom"] || "00:00:00"}
                                </div>

                                <div>
                                  <strong>⏱️ Total:</strong>{" "}
                                  {curso.grades?.["Tiempo Total Curso"] || "00:00:00"}
                                </div>
                              </>
                            ) : (
                              "❌"
                            )}
                          </td>


                          <td>
                            {curso.pagos?.length
                              ? curso.pagos.map((pago, i) => (
                                <div key={pago.id}>
                                  <a href={pago.pagoUrl} target="_blank" rel="noopener noreferrer">
                                    Pago {i + 1}
                                  </a>
                                </div>
                              ))
                              : "----"}
                          </td>

                          <td>
                            {curso.certificado?.url ? (
                              <a href={curso.certificado.url} target="_blank" rel="noopener noreferrer">
                                Ver
                              </a>
                            ) : (
                              "----"
                            )}
                          </td>

                            </>
                          )}

                          {!esListadoTest && <td className="celda-observacion">
                            {editInscripcionId === curso.id ? (
                              <input
                                type="text"
                                defaultValue={curso.observacion || ""}
                                ref={observacionRef}
                                className="vp-input"
                              />
                            ) : curso.observacion ? (
                              curso.observacion
                            ) : (
                              "👍"
                            )}
                          </td>}

                          <td>
                            {callButton(usuario, curso)}
                            {!esListadoTest && (editInscripcionId === curso.id ? (
                              <>
                                <button
                                  onClick={() => guardarEdicion(curso.id)}
                                  className="vp-btn-save"
                                >
                                  Guardar
                                </button>
                                <button onClick={cancelarEdicion} className="vp-btn-cancel">
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => iniciarEdicion(curso)}
                                className="vp-btn-edit"
                              >
                                Reg. Observación
                              </button>
                            ))}
                          </td>
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ===================== CERTIFICADOS ===================== */}
          {activeSection === "certificados" && (
            <section className="secCard">
              <div className="secCardHeader">
                <h2 className="secTitle">🎓 Certificados</h2>
              </div>

              <ImportarCertificadosMDT courses={courses || []} onImported={() => getCertificados(PATH_CERTIFICADOS)} />

              <div className="inputs_busqueda secFilters">
                <div className="input_group secInputGroup">
                  <input
                    type="text"
                    className="buscador_input secInput"
                    placeholder="🔍 Buscar por cédula"
                    value={cedulaCertificado}
                    onChange={(e) => setCedulaCertificado(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div className="input_group secInputGroup">
                  <input
                    type="text"
                    className="buscador_input secInput"
                    placeholder="🔍 Buscar por nombres y apellidos"
                    value={nombreCertificado}
                    onChange={(e) => setNombreCertificado(e.target.value)}
                    autoComplete="off"
                  />

                  {sugerenciasCertificados.length > 0 && (
                    <ul className="sugerencias_lista secSuggest" role="listbox">
                      {sugerenciasCertificados.map((sug) => (
                        <li
                          key={sug.id}
                          onClick={() => seleccionarSugerenciaCertificado(sug)}
                          className="sugerencia_item secSuggestItem"
                          role="option"
                        >
                          {sug.nombres} {sug.apellidos} — {sug.cedula}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button className="btn_buscar secBtnPrimary" onClick={handleBuscarCertificados}>
                  🔍 Buscar
                </button>

                <button className="btn_limpiar_filtros secBtnDanger" onClick={limpiarFiltrosCertificados}>
                  ❌ Borrar filtros
                </button>
              </div>

              {certificadosFiltrados.length === 0 ? (
                nombreCertificado.trim() === "" && cedulaCertificado.trim() === "" ? (
                  <p className="mensaje_sin_resultados secEmpty">
                    ✍️ Por favor, ingrese un criterio de búsqueda para comenzar.
                  </p>
                ) : (
                  <p className="mensaje_sin_resultados secEmpty">
                    🔍 No se encontraron certificados para esta búsqueda.
                  </p>
                )
              ) : (
                <div className="secResults">
                  {certificadosFiltrados.map((c) => (
                    <div key={c.id} className="card_inscripcion secCardInner">
                      <h3>
                        {c.nombres} {c.apellidos}
                      </h3>
                      <p>
                        <strong>Cédula:</strong> {c.cedula}
                      </p>

                      <p>
                        <strong>Curso:</strong>{" "}
                        {(() => {
                          const cursoEncontrado = courses.find(
                            (course) => course.sigla.toLowerCase() === c.curso.toLowerCase()
                          );
                          return cursoEncontrado ? cursoEncontrado.nombre : c.curso;
                        })()}
                      </p>

                      <p>
                        <strong>Depósito:</strong> ${c.deposito}
                      </p>
                      <p>
                        <strong>Fecha:</strong> {c.certificadoCreatedAt}
                      </p>
                      <p>
                        <strong>Grupo:</strong> {c.grupo}
                      </p>

                      {c.urlDeposito === "EXTERNO" ? (
                        <p className="pendiente_certificado">🌐 Comprobante externo</p>
                      ) : (
                        <a
                          className="btn_ver_comprobante secBtnLink"
                          href={c.urlDeposito}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          📄 Ver comprobante <span>➜</span>
                        </a>
                      )}

                      <br />

                      <div className="secCertTipos">
                        {(c.documentos || [c]).map((doc) => (
                          doc.url ? (
                            <a
                              key={doc.id || `${doc.tipo}-${doc.url}`}
                              className="btn_certificado secCertTipoBtn"
                              href={urlCertificado(doc.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              🎓 Ver certificado {tipoCertificadoLabel(doc.tipo)}
                            </a>
                          ) : null
                        ))}
                        {!(c.documentos || [c]).some((doc) => doc.url) && (
                          <p className="pendiente_certificado">📌 Por certificar</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default Secretaria;
