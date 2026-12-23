import { useEffect, useRef, useState } from "react";
import { LuPhone, LuPlus, LuX } from "react-icons/lu";
import { callDate, callError, callRequest, currency, outcomes } from "./callFollowups";
import "./CallFollowups.css";

export default function CallHistory({ enrollment, participant, canWrite, onClose }) {
  const dialog = useRef(null);
  const submitInProgress = useRef(false);
  const lastAttempt = useRef(null);
  const [form, setForm] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const path = "/enrollments/" + encodeURIComponent(enrollment.id);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    callRequest(path, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(callError(error));
    });
    return () => controller.abort();
  }, [path, refresh]);

  async function save(event) {
    event.preventDefault();
    if (submitInProgress.current) return;
    const values = new FormData(event.currentTarget);
    const next = values.get("nextContact");
    const draft = {
      outcome: values.get("outcome"), notes: values.get("notes").trim(),
      nextContact: next ? new Date(next).toISOString() : null,
    };
    const signature = JSON.stringify(draft);
    if (lastAttempt.current?.signature !== signature) {
      lastAttempt.current = { signature, id: crypto.randomUUID() };
    }
    submitInProgress.current = true;
    setBusy(true);
    setSaveError("");
    setNotice("");
    try {
      await callRequest(path, { data: { ...draft, callId: lastAttempt.current.id } });
      lastAttempt.current = null;
      setForm(false);
      setNotice("Llamada registrada.");
      setRefresh(value => value + 1);
    } catch (error) {
      setSaveError(callError(error));
    } finally {
      submitInProgress.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog className="idr-call-dialog" ref={dialog} aria-labelledby="idr-call-title" onCancel={event => {
      event.preventDefault();
      if (!submitInProgress.current) onClose();
    }}>
      <header className="idr-call-heading">
        <div><h2 id="idr-call-title"><LuPhone aria-hidden="true" /> Seguimiento de llamadas</h2>
          <p>{participant} · {enrollment.fullname}</p>
        </div>
        <button type="button" className="idr-call-close" aria-label="Cerrar seguimiento" disabled={busy} onClick={onClose}><LuX /></button>
      </header>
      <div className="idr-call-body">
        {loadError && <p role="alert">{loadError} <button type="button" onClick={() => setRefresh(value => value + 1)}>Reintentar</button></p>}
        {!data && !loadError && <p role="status">Cargando historial…</p>}
        {data && <>
          <div className="idr-call-metrics">
            <article><span>Llamadas</span><strong>{data.calls.length}</strong></article>
            <article><span>Estado de pago</span><strong>{data.paid ? "Pago confirmado" : "Sin pago confirmado"}</strong></article>
            <article><span>Conversión por seguimiento</span><strong>{data.converted ? "Atribuida" : "Sin atribuir"}</strong>
              {data.converted && <small>{data.conversionAdvisor}</small>}
            </article>
            {data.paidAmount != null && <article><span>Monto confirmado</span><strong>{currency.format(data.paidAmount)}</strong></article>}
            {data.convertedAmount != null && <article><span>Monto atribuido</span><strong>{currency.format(data.convertedAmount)}</strong></article>}
          </div>
          {notice && <p role="status" className="idr-call-notice">{notice}</p>}
          {form && <form className="idr-call-form" onSubmit={save}>
            <label><span id="call-callhistory-outcome">Resultado</span><select aria-labelledby="call-callhistory-outcome" name="outcome" required defaultValue="">
              <option value="">Selecciona el resultado</option>
              {Object.entries(outcomes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <label>Próximo contacto (opcional)<input name="nextContact" type="datetime-local" /></label>
            <label className="idr-call-notes">Nota de la llamada<textarea name="notes" rows="3" maxLength={2000} required /></label>
            {saveError && <p role="alert">{saveError}</p>}
            <div className="idr-call-actions">
              <button type="button" disabled={busy} onClick={() => { setForm(false); setSaveError(""); }}>Cancelar</button>
              <button className="idr-call-primary" type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar llamada"}</button>
            </div>
          </form>}
          <h3>Historial de contactos</h3>
          {data.calls.length ? <ol className="idr-call-history">
            {data.calls.map(call => <li key={call.id}>
              <div><strong>{outcomes[call.outcome]}</strong><time dateTime={call.created_at}>{callDate.format(new Date(call.created_at))}</time></div>
              <p>{call.notes}</p><small>{call.actor_name}</small>
              {call.next_contact_at && <small>Próximo contacto · {callDate.format(new Date(call.next_contact_at))}</small>}
            </li>)}
          </ol> : <p>Aún no hay llamadas registradas.</p>}
        </>}
      </div>
      <footer className="idr-call-actions">
        <button type="button" disabled={busy} onClick={onClose}>Cerrar</button>
        {canWrite && data && !form && <button className="idr-call-primary" type="button" onClick={() => { setNotice(""); setForm(true); }}><LuPlus aria-hidden="true" /> Registrar llamada</button>}
      </footer>
    </dialog>
  );
}
