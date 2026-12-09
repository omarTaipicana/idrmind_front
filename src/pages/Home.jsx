import React, { useEffect, useState, useRef } from "react";
import "./styles/Home.css";
import useAuth from "../hooks/useAuth";
import MyDiagnostics from "./MyDiagnostics";
import EvaluacionCurso from "./EvaluacionCurso";
import IsLoading from "../components/shared/isLoading";
import { useNavigate, useSearchParams } from "react-router-dom";


const certificadoTipo = (tipo) => ({
  cert_emp: "Empresarial", cert_mdt: "MDT", cert_int: "Internacional",
})[tipo] || (tipo ? String(tipo).replace(/^cert_/, "").toUpperCase() : "Certificado");

const certificadoUrl = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = (import.meta.env.VITE_API_URL || import.meta.env.PUBLIC_API_URL || "").replace(/\/+$/, "");
  return base ? `${base}/${String(url).replace(/^\/+/, "")}` : url;
};

const certificadosDelCurso = (curso) => {
  const listado = Array.isArray(curso.certificados) ? curso.certificados : [];
  if (listado.length) return listado.filter((c) => c?.url);
  return curso.certificado?.url ? [curso.certificado] : [];
};

const Home = () => {
  const token = localStorage.getItem("token");
  const [, , , loggedUser, , , , , , , , , , user, setUserLogged] = useAuth();

  const [params] = useSearchParams();
  const [activeSection, setActiveSection] = useState(()=>
    params.get("seccion")==="diagnosticos" ? "diagnosticos" : "datos-personales"
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [cursoAbiertoIndex, setCursoAbiertoIndex] = useState(null);
  const [cursoEvaluar, setCursoEvaluar] = useState(null);
  const menuRef = useRef();
  const hamburgerRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    const checkToken = async () => {
      if (!token) return;
      const success = await loggedUser();
      if (!success) {
        console.log("❌ Token inválido, removido");
        localStorage.removeItem("token");
        setUserLogged(null);
      }
    };
    checkToken();
  }, [token]);

  // Cerrar menú si clic fuera de menú y fuera del botón hamburguesa
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuOpen &&
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        hamburgerRef.current &&
        !hamburgerRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleSelect = (section) => {
    setActiveSection(section);
    setMenuOpen(false);
  };

  const calcularEdad = (fechaNacimiento) => {
    if (!fechaNacimiento) return "";
    const nacimiento = new Date(fechaNacimiento);
    const hoy = new Date();

    let años = hoy.getFullYear() - nacimiento.getFullYear();
    let meses = hoy.getMonth() - nacimiento.getMonth();
    let dias = hoy.getDate() - nacimiento.getDate();

    if (dias < 0) {
      meses--;
      const ultimoMes = new Date(hoy.getFullYear(), hoy.getMonth(), 0);
      dias += ultimoMes.getDate();
    }

    if (meses < 0) {
      años--;
      meses += 12;
    }

    return `${años} años ${meses} meses ${dias} días`;
  };

  return (
    <div className="homePage">
      <div className="homeShell">
        {/* Botón hamburguesa para mobile */}
        <button
          ref={hamburgerRef}
          className={`homeHamburger ${menuOpen ? "is-open" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
        >
          <span className="homeHamburgerLine"></span>
          <span className="homeHamburgerLine"></span>
          <span className="homeHamburgerLine"></span>
        </button>

        {/* Overlay mobile */}
        <div
          className={`homeOverlay ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen(false)}
          aria-hidden={!menuOpen}
        />

        {/* Menú lateral */}
        <nav
          className={`homeMenu ${menuOpen ? "open" : ""}`}
          ref={menuRef}
          aria-hidden={!menuOpen && window.innerWidth <= 768}
        >
          <div className="homeMenuHeader">
            <img
              src="/images/idrmind_sf.png"
              alt="iDr.Mind"
              className="homeMenuLogo"
            />
            <p className="homeMenuSubtitle">Panel del estudiante</p>
          </div>

          <button
            className={`homeMenuBtn ${activeSection === "datos-personales" ? "active" : ""
              }`}
            onClick={() => handleSelect("datos-personales")}
          >
            📄 Datos Personales
          </button>

          <button
            className={`homeMenuBtn ${activeSection === "cursos" ? "active" : ""}`}
            onClick={() => handleSelect("cursos")}
          >
            📚 Cursos y Certificados
          </button>

          <button
            className={`homeMenuBtn ${activeSection === "calificaciones" ? "active" : ""
              }`}
            onClick={() => handleSelect("calificaciones")}
          >
            📝 Calificaciones
          </button>

          <button
            className={`homeMenuBtn ${activeSection === "pagos" ? "active" : ""}`}
            onClick={() => handleSelect("pagos")}
          >
            💳 Pagos
          </button>

          <button
            className={`homeMenuBtn ${activeSection === "diagnosticos" ? "active" : ""}`}
            onClick={() => handleSelect("diagnosticos")}
          >
            Mis diagnósticos
          </button>

          <button
            className={`homeMenuBtn ${activeSection === "advertencia" ? "active" : ""
              }`}
            onClick={() => handleSelect("advertencia")}
          >
            ⚠️ Importante
          </button>
        </nav>

        <main className="homeContent" tabIndex="-1">
          {activeSection === "diagnosticos" && <MyDiagnostics />}
          {/* ===== Datos personales ===== */}
          {activeSection === "datos-personales" && (
            <section className="homeCard">
              <div className="homeCardHeader">
                <h2 className="homeTitle">📄 Datos personales</h2>
              </div>

              {user ? (
                <ul className="homeDataGrid">
                  <li className="homeDataItem">
                    <span className="homeDataLabel">Nombre</span>
                    <span className="homeDataValue">
                      {user.firstName && user.lastName ? (
                        `${user.firstName} ${user.lastName}`
                      ) : (
                        <span
                          className="homeWarn"
                          onClick={() => navigate("/login")}
                          style={{ cursor: "pointer" }}
                        >
                          Complete información
                        </span>
                      )}
                    </span>
                  </li>

                  <li className="homeDataItem">
                    <span className="homeDataLabel">Cédula</span>
                    <span className="homeDataValue">
                      {user.cI || <span
                        className="homeWarn"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                      >
                        Complete información
                      </span>}
                    </span>
                  </li>

                  <li className="homeDataItem">
                    <span className="homeDataLabel">Email</span>
                    <span className="homeDataValue">
                      {user.email || <span
                        className="homeWarn"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                      >
                        Complete información
                      </span>}
                    </span>
                  </li>

                  <li className="homeDataItem">
                    <span className="homeDataLabel">Celular</span>
                    <span className="homeDataValue">
                      {user.cellular || <span
                        className="homeWarn"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                      >
                        Complete información
                      </span>}
                    </span>
                  </li>

                  <li className="homeDataItem">
                    <span className="homeDataLabel">Edad</span>
                    <span className="homeDataValue">
                      {user.dateBirth ? (
                        calcularEdad(user.dateBirth)
                      ) : (
                        <span
                          className="homeWarn"
                          onClick={() => navigate("/login")}
                          style={{ cursor: "pointer" }}
                        >
                          Complete información
                        </span>
                      )}
                    </span>
                  </li>

                  <li className="homeDataItem">
                    <span className="homeDataLabel">Provincia</span>
                    <span className="homeDataValue">
                      {user.province || <span
                        className="homeWarn"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                      >
                        Complete información
                      </span>}
                    </span>
                  </li>

                  <li className="homeDataItem">
                    <span className="homeDataLabel">Ciudad</span>
                    <span className="homeDataValue">
                      {user.city || <span
                        className="homeWarn"
                        onClick={() => navigate("/login")}
                        style={{ cursor: "pointer" }}
                      >
                        Complete información
                      </span>}
                    </span>
                  </li>

                </ul>
              ) : (
                <IsLoading />
              )}
            </section>
          )}

          {/* ===== Cursos ===== */}
          {activeSection === "cursos" && (
            <section className="homeCard">
              <div className="homeCardHeader">
                <h2 className="homeTitle">📚 Cursos y Certificados</h2>
              </div>

              {user?.courses?.length > 0 ? (
                <ul className="homeList">
                  {user.courses.map((curso, i) => (
                    <li key={i} className="homeListItem">
                      <div className="homeListTop">
                        <span className="homeDot">•</span>
                        <a
                          className="homeLink"
                          href={`https://aulavirtual.idrmind.com/course/view.php?name=${curso.curso}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {curso.fullname}
                        </a>
                      </div>

                      <div className="homeListBottom">
                        {certificadosDelCurso(curso).length > 0 ? (
                          <div className="homeCertificadosTipos">
                            {certificadosDelCurso(curso).map((cert, idx) => (
                              <a
                                key={cert.id || `${cert.tipo || "cert"}-${idx}`}
                                className="homeLinkCert"
                                href={certificadoUrl(cert.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                🎓 Certificado {certificadoTipo(cert.tipo)}
                              </a>
                            ))}
                          </div>
                        ) : (
                          <span className="homeMuted">No hay certificado disponible</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="homeMuted">No hay cursos registrados.</p>
              )}
            </section>
          )}

          {/* ===== Calificaciones ===== */}
          {activeSection === "calificaciones" && (
            <section className="homeCard">
              <div className="homeCardHeader">
                <h2 className="homeTitle">📝 Calificaciones</h2>
              </div>

              {user?.courses?.length > 0 ? (
                <ul className="homeList">
                  {user.courses.map((curso, index) => {


                    const calificaciones = curso.grades || {};
                    const estaAbierto = cursoAbiertoIndex === index;

                    return (
                      <li key={index} className="homeListItem">
                        <button
                          onClick={() => setCursoAbiertoIndex(estaAbierto ? null : index)}
                          className="homeToggle"
                          type="button"
                        >
                          <span className="homeToggleArrow">{estaAbierto ? "▼" : "▶"}</span>
                          <span className="homeToggleText">{curso.fullname}</span>
                        </button>

                        {estaAbierto && (
                          <>
                            {/* Estados */}
                            {!curso.inscripcion && (
                              <p className="homeStatus danger">
                                ❌ No tiene inscripción en este curso.
                              </p>
                            )}

                            {curso.inscripcion && !curso.matriculado && (
                              <p className="homeStatus warn">
                                ⚠️ Está inscrito pero no matriculado. Solicite a soporte su
                                matriculación.
                              </p>
                            )}

                            {/* ✅ Calificaciones: se muestran si existen, sin depender de inscripcion/matriculado */}
                            {Object.keys(calificaciones).length > 0 ? (
                              <>
                                <ul className="homeNotes">
                                  {Object.entries(calificaciones)
                                    .filter(
                                      ([actividad]) =>
                                        ![
                                          "Tiempo Actividad Curso",
                                          "Tiempo Actividad Minutos",
                                          "Tiempo Zoom",
                                          "Tiempo Zoom Minutos",
                                          "Tiempo Total Curso",
                                          "Tiempo Total Minutos",
                                        ].includes(actividad)
                                    )
                                    .map(([actividad, nota]) => (
                                      <li key={actividad} className="homeNoteItem">
                                        <strong>{actividad}:</strong> {nota}
                                      </li>
                                    ))}



                                  {calificaciones["Tiempo Total Curso"] &&
                                    calificaciones["Tiempo Total Curso"] !== "00:00:00" && (
                                      <li className="homeNoteItem">
                                        <div style={{ fontSize: "0.85rem", lineHeight: "1.4" }}>
                                          <div>
                                            <strong>📚 Aula virtual:</strong>{" "}
                                            {calificaciones["Tiempo Actividad Curso"]}
                                          </div>

                                          <div>
                                            <strong>🎥 Clase Zoom:</strong>{" "}
                                            {calificaciones["Tiempo Zoom"]}
                                          </div>

                                          <div>
                                            <strong>⏱️ Total:</strong>{" "}
                                            {calificaciones["Tiempo Total Curso"]}
                                          </div>
                                        </div>
                                      </li>
                                    )}




                                </ul>

                                {curso.inscripcion && (
                                  <button
                                    type="button"
                                    className="homeBtnLink"
                                    onClick={() =>
                                      navigate(`/evaluacion/${curso.inscripcion.id}`, {
                                        state: {
                                          userId: user.id,
                                          courseId: curso.inscripcion.courseId,
                                          courseName: curso.fullname,
                                        },
                                      })
                                    }
                                  >
                                    ⭐ Evaluar curso
                                  </button>
                                )}
                              </>
                            ) : (
                              <p className="homeMuted">No hay calificaciones registradas.</p>
                            )}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="homeMuted">No hay cursos registrados.</p>
              )}

            </section>
          )}

          {/* ===== Pagos ===== */}
          {activeSection === "pagos" && (
            <section className="homeCard">
              <div className="homeCardHeader">
                <h2 className="homeTitle">💳 Pagos</h2>
              </div>

              {user?.courses?.some((c) => c.pagos?.length > 0) ? (
                <div className="homePayments">
                  {user.courses.map((curso, i) => {
                    if (!curso.pagos || curso.pagos.length === 0) return null;

                    return (
                      <div key={i} className="homePaymentCourse">
                        <p className="homePaymentCourseTitle">
                          <strong>Curso:</strong> {curso.fullname}
                        </p>

                        {curso.pagos.map((pago, j) => {
                          const extras = [];
                          if (pago.moneda) extras.push("moneda");
                          if (pago.distintivo) extras.push("distintivo");

                          return (
                            <div key={j} className="homePaymentItem">
                              <p>
                                <strong>Pago #{j + 1}</strong>{" "}
                                {j === 0
                                  ? `por el certificado${extras.length > 0
                                    ? ", incluyendo " + extras.join(" y ")
                                    : ""
                                  }`
                                  : extras.length > 0
                                    ? `por ${extras.join(" y ")}`
                                    : ""}
                                .
                              </p>

                              <p>
                                <strong>Estado:</strong>{" "}
                                {pago.verificado ? (
                                  <span className="homeStatus ok">✅ Verificado</span>
                                ) : (
                                  <span className="homeStatus pending">⏳ Por verificar</span>
                                )}
                              </p>

                              <p>
                                <strong>Monto:</strong> ${pago.valorDepositado}
                              </p>

                              <a
                                href={pago.pagoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="homeBtnLink"
                              >
                                Ver comprobante de pago <span>➜</span>
                              </a>

                              <hr className="homeDivider" />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="homeMuted">No se encontraron pagos registrados.</p>
              )}
            </section>
          )}

          {/* ===== Advertencia ===== */}
          {activeSection === "advertencia" && (
            <section className="homeCard">
              <div className="homeCardHeader">
                <h2 className="homeTitle">⚠️ Importante</h2>
              </div>

              <div className="homeNotice">
                <p>
                  Verifica que tus datos personales estén correctos, ya que los
                  nombres y la información que ingreses aquí se reflejarán en tus
                  certificados. Puedes modificar tu información desde tu perfil,
                  asegurándote de usar tildes y caracteres especiales correctamente.
                </p>
                <p>
                  Si detectas que tu correo registrado en Moodle es diferente al de
                  tu perfil, es posible que no veas tu información de cursos y
                  calificaciones. En ese caso, solicita al administrador la
                  corrección correspondiente.
                </p>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default Home;
