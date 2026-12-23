import { useTranslation } from "../../preferences/Preferences";
import { useId, useState } from "react";
import { LuBrain, LuChevronDown, LuFileSearch, LuGraduationCap } from "react-icons/lu";

const enrollmentDate = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "medium",
  timeZone: "America/Guayaquil",
});
const amount = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
});

function paymentSummary(enrollment, payments, isTest) {
  if (isTest) return enrollment.pagado ? "Pagado" : "No pagado";
  if (payments.some(payment => payment.verificado)) return "Pago verificado";
  return payments.length ? "Pago por verificar" : "Sin pago registrado";
}

export default function ParticipantSearchResult({ participant, renderFollowup }) {
  const t = useTranslation();
  const controlsId = useId();
  const enrollments = participant.courses || [];
  const courses = enrollments.filter(enrollment => enrollment.tipo !== "test_psicotecnico");
  const tests = enrollments.filter(enrollment => enrollment.tipo === "test_psicotecnico");
  const [selection, setSelection] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const mode = selection ?? (courses.length || !tests.length ? "courses" : "tests");
  const isTest = mode === "tests";
  const visible = isTest ? tests : courses;
  const fields = [
    ["Cédula", participant.cI], ["Celular", participant.cellular],
    ["Correo", participant.email], ["Subsistema", participant.subsistema],
  ];

  function changeMode(next) {
    if (next === mode) return;
    setSelection(next);
    setExpanded(null);
  }

  return (
    <article className="secParticipant">
      <header className="secParticipantHeader">
        <h3>{participant.firstName} {participant.lastName}</h3>
        <dl>
          {fields.filter(([, value]) => value).map(([label, value]) => (
            <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </header>
      <div className="idr-table-switch secParticipantSwitch" role="group" aria-label="Tipo de inscripción">
        <button type="button" aria-pressed={!isTest} onClick={() => changeMode("courses")}>
          <LuGraduationCap aria-hidden="true" /> {t("Cursos")} ({courses.length})
        </button>
        <button type="button" aria-pressed={isTest} onClick={() => changeMode("tests")}>
          <LuBrain aria-hidden="true" /> {t("Test")} ({tests.length})
        </button>
      </div>
      <div className="secEnrollmentList">
        {!visible.length && <p className="secEnrollmentEmpty">Sin {isTest ? "tests" : "cursos"} registrados.</p>}
        {visible.map((enrollment, index) => {
          const panelId = `${controlsId}-${mode}-${index}`;
          const open = expanded === panelId;
          const payments = enrollment.pagos || [];
          const date = new Date(enrollment.createdAt);
          const paid = isTest ? enrollment.pagado : payments.some(payment => payment.verificado);
          const summary = paymentSummary(enrollment, payments, isTest);
          return (
            <div className="secEnrollment" key={enrollment.id || panelId}>
              <div className="secEnrollmentRow">
                <button type="button" className="secEnrollmentToggle" aria-expanded={open}
                  aria-controls={panelId} onClick={() => setExpanded(open ? null : panelId)}>
                  <LuChevronDown aria-hidden="true" />
                  <span className="secEnrollmentTitle">
                    <strong>{enrollment.fullname || enrollment.curso}</strong>
                    {!isTest && <small>{enrollment.createdAt && !Number.isNaN(date.getTime())
                      ? enrollmentDate.format(date) : "Sin fecha de inscripción"}</small>}
                  </span>
                  <span className="secEnrollmentStates">
                    {!isTest && <span className={`secEnrollmentBadge${enrollment.matriculado && enrollment.moodleAvailable !== false ? " secEnrollmentBadge--ok" : ""}`}>
                      {enrollment.moodleAvailable === false ? t("Datos de Moodle no disponibles")
                        : enrollment.matriculado ? t("Matriculado") : t("Sin matrícula")}
                    </span>}
                    <span className={`secEnrollmentBadge${paid ? " secEnrollmentBadge--ok" : payments.length ? " secEnrollmentBadge--pending" : ""}`}>
                      {t(summary)}
                    </span>
                  </span>
                </button>
                {renderFollowup(participant, enrollment)}
              </div>
              <div id={panelId} className="secEnrollmentDetail" hidden={!open}>
                {open && <>
                  {!isTest && <p><strong>{t("Calificación")}</strong> · {enrollment.moodleAvailable === false
                    ? "Datos no disponibles" : enrollment.grades?.["Nota Final"] ?? "Sin calificación"}</p>}
                  <h4>{t("Pagos relacionados")}</h4>
                  {payments.length ? (
                    <ul className="secEnrollmentPayments">
                      {payments.map((payment, paymentIndex) => (
                        <li key={payment.id || paymentIndex}>
                          <strong>{payment.valorDepositado != null ? amount.format(Number(payment.valorDepositado)) : `Pago ${paymentIndex + 1}`}</strong>
                          <span>{payment.verificado ? "Verificado" : "Por verificar"}</span>
                          {payment.moneda && <small>Incluye moneda</small>}
                          {payment.distintivo && <small>Incluye distintivo</small>}
                          {payment.pagoUrl && <a href={payment.pagoUrl} target="_blank" rel="noopener noreferrer">
                            <LuFileSearch aria-hidden="true" /> {t("Ver comprobante")}
                          </a>}
                        </li>
                      ))}
                    </ul>
                  ) : <p>{t("Sin pagos registrados.")}</p>}
                </>}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
