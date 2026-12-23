import { useTranslation } from "../preferences/Preferences";
import ParticipantSearchResult from "../components/secretaria/ParticipantSearchResult";
import PaymentCourseCode from "../components/shared/PaymentCourseCode";
import { useOutletContext } from "react-router-dom";
import CallHistory from "../components/followups/CallHistory";
import { LuSearch, LuClipboardList, LuPhone, LuGraduationCap, LuBrain, LuDownload, LuFilterX, LuFileSearch, LuPencil, LuSave, LuX, LuArrowDown, LuArrowUp, LuCircleCheck, LuCircleX, LuGlobe, LuBookOpen, LuVideo, LuClock } from "react-icons/lu";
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
  const t = useTranslation();
  const access = useOutletContext();
  const canReadCalls = access?.pages?.principal || access?.permissions?.includes("enrollments.read");
  const canWriteCalls = access?.pages?.principal || access?.permissions?.includes("enrollments.update");
  const [callHistory, setCallHistory] = useState(null);

  function callButton(usuario, curso) {
    return canReadCalls && <button type="button" className="idr-call-open" onClick={() => setCallHistory({
      enrollment: curso, participant: [usuario.firstName, usuario.lastName].filter(Boolean).join(" "),
    })}><LuPhone aria-hidden="true" /> {t("Seguimiento")}</button>;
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
        esListadoTest ? t("Test") : t("Curso"),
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
                <h2 className="secTitle"><LuSearch aria-hidden="true" /> {t("Buscador")}</h2>
              </div>

              <div className="secOfficeFilters secFilters" role="group" aria-label="Filtros de inscripciones">
                <div className="secOfficeFields">
                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-inputCedula">{t("Cédula")}</label>
                  <input
                    id="sec-inputCedula"
                    type="text"
                    className="buscador_input secInput"
                    placeholder={t("Buscar por cédula")}
                    value={inputCedula}
                    onChange={(e) => setInputCedula(e.target.value)}
                  />
                </div>

                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-inputNombre">{t("Nombres y apellidos")}</label>
                  <input
                    id="sec-inputNombre"
                    type="text"
                    className="buscador_input secInput"
                    placeholder={t("Buscar por nombres y apellidos")}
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

                </div>
                <div className="secOfficeTools">
                  <button type="button" className="secOfficePrimary" onClick={handleBuscar}>
                    <LuSearch aria-hidden="true" /> {t("Buscar")}
                  </button>
                  <button type="button" onClick={limpiarFiltros}>
                    <LuFilterX aria-hidden="true" /> {t("Limpiar filtros")}
                  </button>
                </div>
              </div>

              {/* Resultados */}
              {busquedaRealizada && !isLoading ? (
                users.total > 0 ? (
                  <div className="secParticipantResults">
                    {users.data?.map(participant => (
                      <ParticipantSearchResult key={participant.id} participant={participant} renderFollowup={callButton} />
                    ))}
                  </div>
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
                <h2 className="secTitle"><LuClipboardList aria-hidden="true" /> {t("Listado")}</h2>
              </div>

              <div className="sec-list-mode" role="group" aria-label="Tipo de listado">
                <button type="button" aria-pressed={tipoListado === "curso"} onClick={() => cambiarTipoListado("curso")}>
                  <LuGraduationCap aria-hidden="true" /> {t("Cursos")}
                </button>
                <button type="button" aria-pressed={esListadoTest} onClick={() => cambiarTipoListado("test_psicotecnico")}>
                  <LuBrain aria-hidden="true" /> {t("Test")}
                </button>
              </div>

              <div className="secOfficeFilters secFilters" role="group" aria-label="Filtros de pagos">
                <div className="secOfficeFields">
                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-cedulaTemporal">{t("Cédula")}</label>
                  <input
                    id="sec-cedulaTemporal"
                    type="text"
                    placeholder="Buscar por cédula..."
                    value={cedulaTemporal}
                    onChange={(e) => setCedulaTemporal(e.target.value)}
                    className="buscador_input secInput"
                  />
                </div>

                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-busquedaTemporal">{t("Nombre")}</label>
                  <input
                    id="sec-busquedaTemporal"
                    type="text"
                    placeholder="Buscar por nombre..."
                    value={busquedaTemporal}
                    onChange={(e) => setBusquedaTemporal(e.target.value)}
                    className="buscador_input secInput"
                  />
                </div>

                {!esListadoTest && <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-filtroDetalle">{t("Aprobación")}</label>
                  <select
                    id="sec-filtroDetalle"
                    value={filtroDetalle}
                    onChange={(e) => setFiltroDetalle(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">{t("Aprobación")}</option>
                    <option value="true">Aprobado</option>
                    <option value="false">No aprobado</option>
                  </select>
                </div>}

                {!esListadoTest && <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-filtroUltimoAcceso">{t("Acceso a Moodle")}</label>
                  <select
                    id="sec-filtroUltimoAcceso"
                    value={filtroUltimoAcceso}
                    onChange={(e) => setFiltroUltimoAcceso(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">{t("Acceso a Moodle")}</option>
                    <option value="true">Accede</option>
                    <option value="false">No Accede</option>
                  </select>
                </div>}

                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-filtroPago">{t("Pagos")}</label>
                  <select
                    id="sec-filtroPago"
                    value={filtroPago}
                    onChange={(e) => setFiltroPago(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">{t("Pagos")}</option>
                    <option value="true">Con pago</option>
                    <option value="false">Sin pago</option>
                  </select>
                </div>

                {!esListadoTest && <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-filtroCertificado">{t("Certificados")}</label>
                  <select
                    id="sec-filtroCertificado"
                    value={filtroCertificado}
                    onChange={(e) => setFiltroCertificado(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">{t("Certificados")}</option>
                    <option value="true">Con certificado</option>
                    <option value="false">Sin certificado</option>
                  </select>
                </div>}

                {!esListadoTest && <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-filtroCurso">{t("Curso")}</label>
                  <select
                    id="sec-filtroCurso"
                    value={filtroCurso}
                    onChange={(e) => setFiltroCurso(e.target.value)}
                    className="buscador_input secInput"
                  >
                    <option value="">Todos los cursos</option>
                    {courses?.filter(c => c.tipo !== "test_psicotecnico").map((c) => (
                      <option key={c.id} value={c.sigla}>
                        {c.nombre || c.sigla}{c.nombre && c.sigla ? ` (${c.sigla})` : ""}
                      </option>
                    ))}
                  </select>
                </div>}

                </div>
                <div className="secOfficeTools">
                  <button
                    type="button" className="secOfficePrimary"
                    onClick={() => {
                      setNombreBuscado(busquedaTemporal);
                      setCedulaBuscada(cedulaTemporal);
                    }}
                  >
                    <LuSearch aria-hidden="true" /> {t("Buscar")}
                  </button>
                  <button
                    type="button"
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
                    <LuFilterX aria-hidden="true" /> {t("Limpiar filtros")}
                  </button>
                  <button
                    type="button"
                    onClick={descargarMatrizListado}
                    disabled={isLoading || !users.total}
                  >
                    <LuDownload aria-hidden="true" /> {t("Descargar Reporte")}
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
                <table className={`tabla-pagos secTable idr-polished-table idr-payment-validation secOfficeTable${esListadoTest ? " sec-table-test" : ""}`}>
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
                        Fecha {ordenFecha === "desc" ? <LuArrowDown aria-hidden="true" /> : <LuArrowUp aria-hidden="true" />}
                      </th>
                      <th>{t("Cédula")}</th>
                      <th>Email</th>
                      <th className="col-curso">{t("Nombre")}</th>
                      <th className="col-curso">{t("Celular")}</th>
                      <th className="col-curso">{esListadoTest ? t("Test") : t("Curso")}</th>
                      {!esListadoTest && <>
                        <th>{t("Calificación")}</th>
                        <th>{t("Matriculado")}</th>
                        <th>{t("Actividad en Moodle")}</th>
                      </>}
                      <th>{esListadoTest ? t("Estado de pago") : t("Pagos")}</th>
                      {!esListadoTest && <><th>{t("Certificado")}</th><th>{t("Observación")}</th></>}
                      <th>{t("Acción")}</th>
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
                            <td className="idr-payment-person">{usuario.email}</td>

                            <td className="col-curso idr-payment-person">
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
                                className="col-curso email-copy idr-payment-person"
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
                                className="col-curso idr-payment-person"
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
                          <td className="idr-payment-course">
                            <PaymentCourseCode code={curso.curso} name={curso.fullname} />
                          </td>



                          <td>{curso.moodleAvailable === false ? "Datos no disponibles" : curso.grades?.["Nota Final"] ?? "Sin calificación"}</td>


                          <td>{curso.moodleAvailable === false ? "—" : curso.matriculado ? <LuCircleCheck className="vpFlag vpFlag--yes" role="img" aria-label="Sí" /> : <LuCircleX className="vpFlag" role="img" aria-label="No" />}</td>


                          <td className="vpTdTiempo">
                            {curso.moodleAvailable === false ? "Datos no disponibles" : curso.acces ? (
                              <>
                                <div>
                                  <strong><LuBookOpen aria-hidden="true" /> Aula:</strong>{" "}
                                  {curso.grades?.["Tiempo Actividad Curso"] || "00:00:00"}
                                </div>

                                <div>
                                  <strong><LuVideo aria-hidden="true" /> Zoom:</strong>{" "}
                                  {curso.grades?.["Tiempo Zoom"] || "00:00:00"}
                                </div>

                                <div>
                                  <strong><LuClock aria-hidden="true" /> Total:</strong>{" "}
                                  {curso.grades?.["Tiempo Total Curso"] || "00:00:00"}
                                </div>
                              </>
                            ) : (
                              <LuCircleX className="vpFlag" role="img" aria-label="Sin actividad" />
                            )}
                          </td>


                          <td>
                            {curso.pagos?.length
                              ? <div className="vpActions">{curso.pagos.map((pago, i) => (
                                  <a key={pago.id} className="idr-history-trigger idr-payment-icon" aria-label={`Ver pago ${i + 1}`} title={`Ver pago ${i + 1}`} href={pago.pagoUrl} target="_blank" rel="noopener noreferrer">
                                    <LuFileSearch aria-hidden="true" />
                                  </a>
                              ))}</div>
                              : "—"}
                          </td>

                          <td>
                            {curso.certificado?.url ? (
                              <a className="idr-history-trigger idr-payment-icon" aria-label={t("Ver certificado")} title={t("Ver certificado")} href={curso.certificado.url} target="_blank" rel="noopener noreferrer">
                                <LuGraduationCap aria-hidden="true" />
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>

                            </>
                          )}

                          {!esListadoTest && <td className="celda-observacion idr-payment-observation">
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
                              "—"
                            )}
                          </td>}

                          <td>
                            <div className="vpActions">
                            {callButton(usuario, curso)}
                            {!esListadoTest && (editInscripcionId === curso.id ? (
                              <>
                                <button
                                  onClick={() => guardarEdicion(curso.id)}
                                  className="idr-history-trigger idr-payment-icon" aria-label={t("Guardar")} title={t("Guardar")}
                                >
                                  <LuSave aria-hidden="true" />
                                </button>
                                <button onClick={cancelarEdicion} className="idr-history-trigger idr-payment-icon" aria-label={t("Cancelar")} title={t("Cancelar")}>
                                  <LuX aria-hidden="true" />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => iniciarEdicion(curso)}
                                className="idr-history-trigger idr-payment-icon" aria-label="Registrar observación" title="Registrar observación"
                              >
                                <LuPencil aria-hidden="true" />
                              </button>
                            ))}
                            </div>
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
                <h2 className="secTitle"><LuGraduationCap aria-hidden="true" /> {t("Certificados")}</h2>
              </div>

              <ImportarCertificadosMDT courses={courses || []} onImported={() => getCertificados(PATH_CERTIFICADOS)} />

              <div className="secOfficeFilters secFilters" role="group" aria-label="Filtros de certificados">
                <div className="secOfficeFields">
                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-cedulaCertificado">{t("Cédula")}</label>
                  <input
                    id="sec-cedulaCertificado"
                    type="text"
                    className="buscador_input secInput"
                    placeholder={t("Buscar por cédula")}
                    value={cedulaCertificado}
                    onChange={(e) => setCedulaCertificado(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div className="input_group secInputGroup">
                  <label className="secOfficeLabel" htmlFor="sec-nombreCertificado">{t("Nombres y apellidos")}</label>
                  <input
                    id="sec-nombreCertificado"
                    type="text"
                    className="buscador_input secInput"
                    placeholder={t("Buscar por nombres y apellidos")}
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

                </div>
                <div className="secOfficeTools">
                  <button type="button" className="secOfficePrimary" onClick={handleBuscarCertificados}>
                    <LuSearch aria-hidden="true" /> {t("Buscar")}
                  </button>
                  <button type="button" onClick={limpiarFiltrosCertificados}>
                    <LuFilterX aria-hidden="true" /> {t("Limpiar filtros")}
                  </button>
                </div>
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
                <div className="secResults secOfficeCertificates">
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
                          const cursoEncontrado = (courses || []).find(
                            (course) => course.sigla?.toLowerCase() === c.curso?.toLowerCase()
                          );
                          return <PaymentCourseCode code={c.curso} name={cursoEncontrado?.nombre} />;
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
                        <p className="pendiente_certificado"><LuGlobe aria-hidden="true" /> Comprobante externo</p>
                      ) : (
                        <a
                          className="btn_ver_comprobante secBtnLink"
                          href={c.urlDeposito}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <LuFileSearch aria-hidden="true" /> {t("Ver comprobante")}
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
                              <LuGraduationCap aria-hidden="true" /> Ver certificado {tipoCertificadoLabel(doc.tipo)}
                            </a>
                          ) : null
                        ))}
                        {!(c.documentos || [c]).some((doc) => doc.url) && (
                          <p className="pendiente_certificado"><LuClock aria-hidden="true" /> Por certificar</p>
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
