import { LuDownload, LuUpload } from "react-icons/lu";
import ModuleSections from "../components/shared/ModuleSections";
import React, { useEffect, useMemo, useState } from "react";
import useCrud from "../hooks/useCrud";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";
import IsLoading from "../components/shared/isLoading";
import "./styles/Instituto.css";
import { useOutletContext } from "react-router-dom";

const Instituto = () => {
  
  const user = useOutletContext();
  const isSuperAdmin = user?.isSuperAdmin === true;
  const [filtroCurso, setFiltroCurso] = useState("");

  const rolePath = useMemo(() => {
    if (!user) return "";

    // SUPERADMIN → toma del select
    if (isSuperAdmin) {
      return filtroCurso || "";
    }

    // USUARIO NORMAL → toma del rol
    return user?.role?.replace("instituto_", "") || "";
  }, [user, isSuperAdmin, filtroCurso]);

  const PATH_CERTIFICADOS = rolePath
    ? `/instituto/certificados/${rolePath}`
    : null;

  const PATH_CERTIFICADOS_DESCARGAR = rolePath
    ? `/instituto/certificados/${rolePath}/descargar`
    : null;

  const PATH_CERTIFICADOS_SUBIR = rolePath
    ? `/instituto/certificados/${rolePath}/subir`
    : null;
  const PATH_COURSES = "/courses";

  const [listado, setListado] = useState(null);
  const [revision, setRevision] = useState(0);
  const [, , , , , , , , , , , , , postApiDownloadZip] = useCrud();
  const [courses, getCourses, , , , coursesError] = useCrud();

  const [activeSection, setActiveSection] = useState("descargar");

  const [selectedArchivos, setSelectedArchivos] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [archivoZip, setArchivoZip] = useState(null);
  const [sendingDownload, setSendingDownload] = useState(false);
  const [sendingUpload, setSendingUpload] = useState(false);

  useEffect(() => {
    if (isSuperAdmin) getCourses(PATH_COURSES);
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!PATH_CERTIFICADOS) return;
    const controller = new AbortController();
    axios.get(`${import.meta.env.VITE_API_URL}${PATH_CERTIFICADOS}`, {
      ...getConfigToken(), signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setListado({ path: PATH_CERTIFICADOS, data });
    }).catch(() => {
      if (!controller.signal.aborted) setListado({ path: PATH_CERTIFICADOS, error: true });
    });
    return () => controller.abort();
  }, [PATH_CERTIFICADOS, revision]);

  const currentList = listado?.path === PATH_CERTIFICADOS ? listado : null;
  const listaArchivos = currentList?.data?.archivos || [];

  const handleSelectAll = (e) => {
    const checked = e.target.checked;
    setSelectAll(checked);

    if (checked) {
      setSelectedArchivos(listaArchivos.map((a) => a.nombreArchivo));
    } else {
      setSelectedArchivos([]);
    }
  };

  const handleSelectOne = (nombreArchivo) => {
    setSelectedArchivos((prev) => {
      if (prev.includes(nombreArchivo)) {
        const nuevo = prev.filter((n) => n !== nombreArchivo);
        setSelectAll(false);
        return nuevo;
      }
      const nuevo = [...prev, nombreArchivo];
      if (nuevo.length === listaArchivos.length) setSelectAll(true);
      return nuevo;
    });
  };

  const handleDescargarSeleccionados = async () => {
    if (selectedArchivos.length === 0) {
      alert("Selecciona al menos un certificado.");
      return;
    }

    const data = { archivos: selectedArchivos };

    try {
      setSendingDownload(true);
      const downloaded = await postApiDownloadZip(PATH_CERTIFICADOS_DESCARGAR, data);
      if (!downloaded) alert("No se pudo descargar el archivo. Inténtalo nuevamente.");
    } catch (err) {
      console.error(err);
      alert("Error al solicitar descarga.");
    } finally {
      setSendingDownload(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setArchivoZip(file || null);
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!archivoZip || !PATH_CERTIFICADOS_SUBIR) {
      alert("Selecciona un comprimido primero.");
      return;
    }

    try {
      setSendingUpload(true);
      const form = new FormData();
      form.append("zip", archivoZip);
      await axios.post(`${import.meta.env.VITE_API_URL}${PATH_CERTIFICADOS_SUBIR}`, form, getConfigToken());
      alert("Archivo subido correctamente.");
      setArchivoZip(null);
      e.target.reset();
      setRevision(value => value + 1);
    } catch (err) {
      console.error(err);
      alert("Error al subir archivo.");
    } finally {
      setSendingUpload(false);
    }
  };

  return (
    <div className="institutoPage">

      <div className="institutoShell">
        <div className="institutoContent" tabIndex="-1">
          <ModuleSections label="Secciones del Instituto"
            sections={[["descargar", "Descargar certificados", LuDownload], ["subir", "Subir certificados firmados", LuUpload]]}
            selected={activeSection} onSelect={setActiveSection} />
          {isSuperAdmin && (
            <label className="instCourseSelect">
              <span>Curso</span>
              <select value={filtroCurso} onChange={(e) => {
                setFiltroCurso(e.target.value);
                setSelectedArchivos([]);
                setSelectAll(false);
                setArchivoZip(null);
                setListado(null);
              }} disabled={sendingUpload || sendingDownload}>
                <option value="">Selecciona un curso</option>
                {Array.isArray(courses) && courses.map((c) => (
                  <option key={c.id} value={c.sigla}>{c.nombre || c.sigla}</option>
                ))}
              </select>
              {coursesError && <span role="alert">No se pudo cargar el catálogo de cursos.</span>}
            </label>
          )}

          {/* ===== Descargar ===== */}
          {activeSection === "descargar" && (
            <section className="institutoCard">
              <div className="institutoCardHeader">
                <h2 className="institutoTitle">📥 Descargar certificados</h2>
              </div>

              {!PATH_CERTIFICADOS ? (
                <p className="institutoMuted">Selecciona un curso para consultar sus certificados.</p>
              ) : currentList?.error ? (
                <div role="alert">
                  <p>No se pudieron consultar los certificados.</p>
                  <button className="instBtnOutline" type="button" onClick={() => {
                    setListado(null);
                    setRevision(value => value + 1);
                  }}>Reintentar</button>
                </div>
              ) : !currentList ? (
                <IsLoading />
              ) : listaArchivos.length > 0 ? (
                <>
                  <p className="institutoDescription">
                    Selecciona uno o varios certificados. El botón “Ver” abre el
                    PDF, y “Descargar” enviará los seleccionados al backend.
                  </p>

                  <span className="instSelectedInfo">
                    {selectedArchivos.length
                      ? `${selectedArchivos.length} seleccionado(s)`
                      : "Ninguno seleccionado"}{" "}
                    de {listaArchivos.length}
                  </span>

                  <div className="instTableWrapper">
                    <table className="instTable">
                      <thead>
                        <tr>
                          <th className="instCheckCell">
                            <input
                              type="checkbox"
                              checked={selectAll}
                              onChange={handleSelectAll}
                            />
                          </th>
                          <th>Cédula</th>
                          <th>Nombre del archivo</th>
                          <th>Ver</th>
                        </tr>
                      </thead>

                      <tbody>
                        {listaArchivos.map((item, idx) => (
                          <tr key={idx}>
                            <td className="instCheckCell">
                              <input
                                type="checkbox"
                                checked={selectedArchivos.includes(
                                  item.nombreArchivo,
                                )}
                                onChange={() =>
                                  handleSelectOne(item.nombreArchivo)
                                }
                              />
                            </td>
                            <td>{item.cedula}</td>
                            <td className="instFileName">
                              {item.nombreArchivo}
                            </td>
                            <td>
                              <a
                                className="instBtnOutline"
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Ver
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="instActions">
                    <button
                      className="instPrimaryBtn"
                      onClick={handleDescargarSeleccionados}
                      disabled={
                        sendingDownload || selectedArchivos.length === 0
                      }
                    >
                      {sendingDownload
                        ? "Generando..."
                        : "Descargar seleccionados"}
                    </button>

                    <span className="instSelectedInfo">
                      {selectedArchivos.length
                        ? `${selectedArchivos.length} seleccionado(s)`
                        : "Ninguno seleccionado"}
                    </span>
                  </div>

                </>
              ) : (
                <div>
                  <p className="institutoMuted">
                    No hay certificados disponibles.
                  </p>

                </div>
              )}
            </section>
          )}

          {/* ===== Subir ===== */}
          {activeSection === "subir" && (
            <section className="institutoCard">
              <div className="institutoCardHeader">
                <h2 className="institutoTitle">
                  📤 Subir certificados firmados
                </h2>
              </div>

              <p className="institutoDescription">
                Sube un archivo comprimido (ZIP/RAR/7Z) con los certificados
                firmados.
              </p>

              <form key={rolePath} className="instUploadForm" onSubmit={handleUpload}>
                <label className="instFileLabel">
                  <span>Archivo comprimido</span>
                  <input
                    type="file"
                    accept=".zip,.rar,.7z"
                    disabled={!PATH_CERTIFICADOS_SUBIR || sendingUpload}
                    onChange={handleFileChange}
                    className="instFileInput"
                  />
                </label>

                {archivoZip && (
                  <p className="instFileNamePreview">
                    Archivo seleccionado: <strong>{archivoZip.name}</strong>
                  </p>
                )}

                <button
                  type="submit"
                  className="instPrimaryBtn"
                  disabled={sendingUpload || !archivoZip || !PATH_CERTIFICADOS_SUBIR}
                >
                  {sendingUpload ? "Subiendo..." : "Subir"}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default Instituto;
