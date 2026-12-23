import { useTranslation } from "../preferences/Preferences";
import MyProfile from "./MyProfile";
import { LuUser, LuGraduationCap, LuClipboardList, LuCreditCard, LuBrain, LuInfo } from "react-icons/lu";
import ModuleSections from "../components/shared/ModuleSections";
import React, { useEffect, useState } from "react";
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

const sections = [
  ["perfil", "Mi perfil", LuUser],
  ["cursos", "Cursos y certificados", LuGraduationCap],
  ["calificaciones", "Calificaciones", LuClipboardList],
  ["pagos", "Pagos", LuCreditCard],
  ["diagnosticos", "Mis diagnósticos", LuBrain],
  ["advertencia", "Información importante", LuInfo],
];

const Home = () => {
  const t = useTranslation();
  const token = localStorage.getItem("token");
  const [, , , loggedUser, , , , , , , , , , user, setUserLogged] = useAuth();

  const [params, setParams] = useSearchParams();
  const activeSection = sections.some(([id]) => id === params.get("seccion"))
    ? params.get("seccion") : "perfil";
  const [cursoAbiertoIndex, setCursoAbiertoIndex] = useState(null);
  const [cursoEvaluar, setCursoEvaluar] = useState(null);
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


  const handleSelect = (section) => {
    const query = new URLSearchParams(params);
    query.set("seccion", section);
    setParams(query);
  };

  return (
    <div className="homePage">
      <div className="homeShell">

        <div className="homeContent" tabIndex="-1">
          <ModuleSections label="Mi cuenta" sections={sections} selected={activeSection} onSelect={handleSelect} />
          {activeSection === "diagnosticos" && <MyDiagnostics />}
          {activeSection === "perfil" && (user ? <MyProfile key={user.id} user={user} onUpdated={setUserLogged} /> : <IsLoading />)}

          {/* ===== Cursos ===== */}
          {activeSection === "cursos" && (
            <section className="homeCard">
              <div className="homeCardHeader">
                <h2 className="homeTitle">📚 {t("Cursos y Certificados")}</h2>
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
                <h2 className="homeTitle">📝 {t("Calificaciones")}</h2>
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
                <h2 className="homeTitle">💳 {t("Pagos")}</h2>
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
        </div>
      </div>
    </div>
  );
};

export default Home;
