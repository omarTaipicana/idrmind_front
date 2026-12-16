import { useEffect, useState } from "react";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";
import "./styles/CertificateRequest.css";

const api = `${import.meta.env.VITE_API_URL}/admin/certificate-rules`;
const fields = [
  ["grade", "min_grade", "Exigir nota final", "Nota mínima (escala de Moodle)", "0.00001", 99999.99999],
  ["classroom", "min_class_minutes", "Exigir tiempo de aula", "Mínimo de aula (minutos)", "1", 525600],
  ["zoom", "min_zoom_minutes", "Exigir asistencia a Zoom", "Mínimo de Zoom (minutos)", "1", 525600],
];

function CourseRequirements({ course, onSaved }) {
  const [requirements, setRequirements] = useState(() =>
    Object.fromEntries(fields.map(([name, key]) => [name, {
      enabled: course[key] != null,
      minimum: course[key] ?? "",
    }]))
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const hasRequirements = fields.some(([name]) => requirements[name].enabled);

  function updateRequirement(name, changes) {
    setRequirements(previous => ({
      ...previous,
      [name]: { ...previous[name], ...changes },
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const payload = Object.fromEntries(fields.map(([name]) => {
      const { enabled, minimum } = requirements[name];
      return [name, enabled ? Number(minimum) : null];
    }));

    try {
      const { data } = await axios.post(`${api}/course/${course.id}`, payload, getConfigToken());
      onSaved({ ...course, ...data });
      setMessage("Requisitos guardados.");
    } catch {
      setMessage("No se pudieron guardar los requisitos.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="certificate-panel" onSubmit={submit}>
    <h2>{course.nombre}</h2>
    <p>{course.version ? `Versión vigente ${course.version}` : "Pendiente de configuración"}</p>
    <fieldset disabled={busy}>
      <legend>Requisitos del curso</legend>
      {fields.map(([name, , title, label, step, max]) => {
        const { enabled, minimum } = requirements[name];
        const minimumId = `certificate-minimum-${name}`;
        return <div className="certificate-requirement" key={name}>
          <label className="certificate-requirement-toggle">
            <input type="checkbox" checked={enabled}
              onChange={event => updateRequirement(name, { enabled: event.target.checked })} />
            {title}
          </label>
          {enabled ? <>
            <label htmlFor={minimumId}>{label}</label>
            <input id={minimumId} type="number" min="0" max={max} step={step} required
              value={minimum}
              onChange={event => updateRequirement(name, { minimum: event.target.value })} />
          </> : <small>No aplica</small>}
        </div>;
      })}
      {!hasRequirements && <p role="status">
        Si guardas con todas las casillas desmarcadas, la solicitud del certificado quedará pendiente de configuración.
      </p>}
      <button>Guardar requisitos</button>
    </fieldset>
    {message && <p role="status">{message}</p>}
  </form>;
}

export default function CertificateRules() {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState("");
  const [minutes, setMinutes] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    axios.get(api, { ...getConfigToken(), signal:controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setData(data);
      setMinutes(String(data.activity.idle_minutes));
    }).catch(() => {
      if (!controller.signal.aborted) setMessage("No se pudo cargar la configuración.");
    });
    return () => controller.abort();
  }, []);

  async function saveActivity(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { data:activity } = await axios.post(`${api}/activity`, { idleMinutes:Number(minutes) }, getConfigToken());
      setData(previous => ({ ...previous, activity }));
      setMessage("Regla de actividad guardada.");
    } catch {
      setMessage("No se pudo guardar la regla.");
    } finally {
      setBusy(false);
    }
  }

  const course = data?.courses.find(item => item.id === selected);
  return <main className="certificate-page">
    <h1>Requisitos de certificación</h1>
    {message && <p role="status">{message}</p>}
    {!data && !message && <p role="status">Cargando configuración…</p>}
    {data && <>
      <form className="certificate-panel" onSubmit={saveActivity}>
        <h2>Actividad en el aula</h2>
        <p>Un intervalo mayor a este límite se descarta completo. Aplica a todos los cursos. Versión vigente {data.activity.id}.</p>
        <label>Límite entre actividades
          <select value={minutes} onChange={event => setMinutes(event.target.value)} disabled={busy}>
            <option value="30">30 minutos</option><option value="60">1 hora</option><option value="120">2 horas</option>
          </select>
        </label>
        <button disabled={busy || Number(minutes) === data.activity.idle_minutes}>Guardar regla global</button>
      </form>
      <label>Curso
        <select value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">Selecciona un curso</option>
          {data.courses.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}
        </select>
      </label>
      {course && <CourseRequirements key={course.id} course={course} onSaved={updated => {
        setData(previous => ({ ...previous, courses:previous.courses.map(item => item.id === updated.id ? updated : item) }));
      }} />}
    </>}
  </main>;
}
