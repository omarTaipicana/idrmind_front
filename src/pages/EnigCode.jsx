import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { LuArrowLeft, LuCircleCheck, LuClock, LuPlay, LuScanLine, LuSparkles, LuUpload, LuUsers } from "react-icons/lu";
import getConfigToken from "../services/getConfigToken";
import "./styles/EnigCode.css";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL + "/enigcode" });
const message = error => error.response?.data?.message || "No se pudo completar la operación.";
const hostConfig = () => getConfigToken();
const roomJoin = code => "/join/" + code;

function useLive(path, config, interval = 1500) {
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    const request = new AbortController();
    let timer;
    async function refresh() {
      try {
        const { data } = await api.get(path, { ...config, signal: request.signal });
        if (!request.signal.aborted) { setSnapshot({ path, data }); setError(""); }
      } catch (err) {
        if (!request.signal.aborted) setError(message(err));
      } finally {
        if (!request.signal.aborted && interval) timer = setTimeout(refresh, interval);
      }
    }
    refresh();
    return () => { request.abort(); clearTimeout(timer); };
  }, [path, config?.headers?.Authorization, interval, revision]);
  return [snapshot?.path === path ? snapshot.data : null, error, () => setRevision(value => value + 1)];
}

function clock(seconds) {
  const value = Math.max(0, seconds);
  return [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, "0")).join(":");
}

function RoomTimer({ room }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!room.started_at || room.ended_at) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [room.started_at, room.ended_at]);
  const seconds = room.started_at ? Math.floor(((room.ended_at ? Date.parse(room.ended_at) : now) - Date.parse(room.started_at)) / 1000) : 0;
  return <span className="eq-pill"><LuClock aria-hidden="true" /> {clock(seconds)}</span>;
}

function Stage({ room }) {
  const score = room.total ? Math.round(room.completed * 100 / room.total) : 0;
  return <section className={`eq-stage eq-${room.state}`}>
    {room.state === "completed" && <div className="eq-confetti" aria-hidden="true">
      {Array.from({length:42}, (_,i) => <i key={i} style={{ "--x": `${(i * 37) % 101}%`, "--delay": `${(i % 9) * .065}s`, "--hue": i * 53 }} />)}
    </div>}
    <div className="eq-stage-head">
      <span className="eq-pill"><LuUsers aria-hidden="true" /> {room.completed} / {room.total}</span>
      <RoomTimer room={room} />
    </div>
    <div className="eq-logo" style={{ "--progress": score / 100, "--level": `${score}%` }}>
      <img src={api.defaults.baseURL + roomJoin(room.code) + "/logo"} alt={room.company} />
      <img className="eq-logo-bright" src={api.defaults.baseURL + roomJoin(room.code) + "/logo"} alt="" aria-hidden="true" />
    </div>
    <div className="eq-progress" role="progressbar" aria-label="Progreso de la sala" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${score}%` }} />
    </div>
    <h2>{room.state === "completed" ? "¡Reto completado!" : room.state === "closed" ? "Sala finalizada" : room.state === "playing" ? "Enciendan el logo" : "Esperando a los participantes"}</h2>
    <p>{score}% completado</p>
  </section>;
}

export default function EnigCode() {
  const [data, error, refresh] = useLive("/rooms", hostConfig(), 0);
  const [code, setCode] = useState(null);
  const [section, setSection] = useState("rooms");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setFailure("");
    try {
      const { data: created } = await api.post("/rooms", new FormData(event.currentTarget), hostConfig());
      refresh();
      setCode(created.code);
    } catch (err) { setFailure(message(err)); } finally { setBusy(false); }
  }
  if (code) return <Host code={code} onBack={() => {setCode(null);refresh();}} />;
  return <div className="eq-page eq-console">
    <header className="eq-heading"><LuSparkles aria-hidden="true" /><h1>EnigCode</h1></header>
    {error && <p role="alert">{error} <button onClick={refresh}>Reintentar</button></p>}
    {!data && !error && <p role="status">Cargando salas…</p>}
    <div className="eq-actions">
      {section !== "rooms" && <button className="eq-secondary" onClick={()=>setSection("rooms")}>Mis salas</button>}
      {data?.admin && section !== "bank" && <button className="eq-secondary" onClick={()=>setSection("bank")}>Administrar banco</button>}
      {data?.contacts && section !== "contacts" && <button className="eq-secondary" onClick={()=>setSection("contacts")}>Correos autorizados</button>}
    </div>
    {section === "bank" && data?.admin && <Bank />}
    {section === "contacts" && data?.contacts && <Contacts />}
    {section === "rooms" && data?.canHost && <>
      <form className="eq-card eq-form" onSubmit={create}>
        <h2>Crear sala</h2>
        <label>Nombre de la capacitación<input name="title" maxLength={120} required /></label>
        <label>Empresa<input name="company" maxLength={120} required /></label>
        <label>Logo de la empresa<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
        <label>Categoría<select name="category"><option value="">Todas</option>{[...new Set(data.filters.map(row=>row.category))].map(item=><option key={item}>{item}</option>)}</select></label>
        <label>Dificultad<select name="difficulty"><option value="">Todas</option>{[...new Set(data.filters.map(row=>row.difficulty))].map(item=><option key={item}>{item}</option>)}</select></label>
        {failure && <p role="alert">{failure}</p>}
        <button disabled={busy}>{busy ? "Creando sala…" : "Crear sala y generar QR"}</button>
      </form>
      <section className="eq-card">
        <h2>Mis salas</h2>
        <p>{data.rooms.length} salas · {data.rooms.reduce((total,room)=>total+room.total,0)} inscripciones</p>
        {!data.rooms.length && <p>Todavía no tienes salas.</p>}
        <ul className="eq-list">{data.rooms.map(room => <li key={room.code}><button className="eq-secondary" onClick={()=>setCode(room.code)}>{room.title}</button>
          <span>{room.company} · {room.completed}/{room.total} completaron</span></li>)}</ul>
      </section>
    </>}
    {data && !data.canHost && section === "rooms" && <p>Tu cuenta no tiene acceso para abrir salas.</p>}
  </div>;
}

function Host({ code, onBack }) {
  const path = "/rooms/" + code;
  const [room,error,refresh] = useLive(path + "/host", hostConfig());
  const [qr,qrError,retryQr] = useLive(room?.state === "waiting" ? path + "/qr" : null,hostConfig(),0);
  const [busy,setBusy] = useState(false);
  const [feedback,setFeedback] = useState("");
  const [project,setProject] = useState(false);
  async function change(action) {
    if (action === "close" && !window.confirm("¿Finalizar la sala con los resultados disponibles?")) return;
    setBusy(true);setFeedback("");
    try { await api.post(path + "/state",{action},hostConfig());refresh(); }
    catch (err) {setFeedback(message(err));} finally {setBusy(false);}
  }
  const counts = room?.players.filter(player => player.finished_at) || [];
  const times = counts.map(player => player.seconds).sort((a,b)=>a-b);
  const middle = Math.floor(times.length / 2);
  const median = times.length ? times.length % 2 ? times[middle] : Math.round((times[middle-1]+times[middle])/2) : null;
  return <div className={`eq-page eq-console ${project ? "eq-project" : ""}`}>
    <div className="eq-actions">
      {!project && <button className="eq-secondary" onClick={onBack}><LuArrowLeft aria-hidden="true" /> Mis salas</button>}
      <button className="eq-secondary" onClick={()=>setProject(value=>!value)}>{project ? "Salir de proyección" : "Proyectar sala"}</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {room && <>
      <h1>{room.title}</h1><Stage room={room} />
      {room.state === "waiting" && <div className="eq-card eq-qr">
        {qr ? <>
          <img src={qr.image} alt="Código QR para entrar a la sala" />
          <a href={qr.url} target="_blank" rel="noreferrer">Abrir enlace para participantes</a>
          <button className="eq-secondary" onClick={async()=>{
            try { await navigator.clipboard.writeText(qr.url);setFeedback("Enlace copiado."); }
            catch {setFeedback("Copia el enlace desde el navegador.");}
          }}><LuScanLine aria-hidden="true" /> Copiar enlace</button>
        </> : qrError ? <button onClick={retryQr}>Reintentar QR</button> : <p>Preparando QR…</p>}
      </div>}
      <div className="eq-actions">
        {room.state === "waiting" && <button disabled={busy || !room.total} onClick={()=>change("start")}><LuPlay aria-hidden="true" /> Iniciar reto</button>}
        {["waiting","playing"].includes(room.state) && <button disabled={busy} className="eq-secondary" onClick={()=>change("close")}>Cerrar sala</button>}
      </div>
      {feedback && <p role="status">{feedback}</p>}
      {["completed","closed"].includes(room.state) && <section className="eq-card">
        <h2>{room.state === "closed" ? "Resultados parciales" : "Resultados"}</h2>
        <div className="eq-metrics">
          <div><strong>{room.completed}/{room.total}</strong> Completaron</div>
          <div><strong>{counts.filter(player=>player.attempts===1).length}</strong> Al primer intento</div>
          <div><strong>{room.players.filter(player=>player.attempts>1).length}</strong> Varios intentos</div>
          <div><strong>{median === null ? "—" : clock(median)}</strong> Tiempo mediano</div>
        </div>
        {!project && <ul className="eq-list">{room.players.map(player=><li key={player.id}>
          <strong>{player.name}</strong><span>{player.finished_at ? clock(player.seconds) : "Sin completar"} · {player.attempts} intentos</span>
        </li>)}</ul>}
      </section>}
    </>}
  </div>;
}

function Contacts() {
  const [after,setAfter] = useState("");
  const [data,error] = useLive("/contacts?after="+encodeURIComponent(after),hostConfig(),0);
  return <section className="eq-card">
    <h2>Correos autorizados</h2>
    {error && <p role="alert">{error}</p>}
    {data?.items.length === 0 && <p>No hay correos con autorización activa en esta página.</p>}
    <ul className="eq-list">{data?.items.map(item=><li key={item.email}><strong>{item.email}</strong>
      <span>{new Date(item.consent_at).toLocaleString("es-EC")} · {item.consent_version}</span></li>)}</ul>
    <div className="eq-actions">
      <button disabled={!after} onClick={()=>setAfter("")}>Primera página</button>
      <button disabled={!data?.more} onClick={()=>setAfter(data.items.at(-1).email)}>Siguiente</button>
    </div>
  </section>;
}

function Bank() {
  const [query,setQuery] = useState("");
  const [after,setAfter] = useState("0");
  const [previous,setPrevious] = useState([]);
  const [data,error,refresh] = useLive(`/bank?search=${encodeURIComponent(query)}&after=${after}`,hostConfig(),0);
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  async function change(operation) {
    setBusy(true);setNotice("");
    try { await operation();refresh(); }
    catch (err) {setNotice(message(err));}
    finally {setBusy(false);}
  }
  return <section className="eq-card">
    <h2>Banco de preguntas</h2>
    <form className="eq-actions" onSubmit={event=>{
      event.preventDefault();
      const file = new FormData(event.currentTarget);
      change(async()=>{const {data:result}=await api.post("/bank",file,hostConfig());setNotice(`${result.added} agregadas · ${result.skipped} duplicadas.`);});
    }}>
      <label>Banco XLSX<input type="file" name="bank" accept=".xlsx" required /></label>
      <button disabled={busy}><LuUpload aria-hidden="true" /> Importar preguntas</button>
    </form>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    <label>Buscar pregunta<input type="search" value={query} onChange={event=>{setQuery(event.target.value);setAfter("0");setPrevious([]);}} /></label>
    <ul className="eq-list">{data?.items.map(item=><li key={item.id}><span><strong>{item.external_id}</strong> · {item.prompt}</span>
      <button disabled={busy} className="eq-secondary" onClick={()=>change(()=>api.patch("/bank/"+item.id,{active:!item.active},hostConfig()))}>{item.active ? "Retirar" : "Reactivar"}</button>
    </li>)}</ul>
    <div className="eq-actions">
      <button disabled={!previous.length} onClick={()=>{setAfter(previous.at(-1));setPrevious(previous.slice(0,-1));}}>Anterior</button>
      <button disabled={!data?.more} onClick={()=>{setPrevious([...previous,after]);setAfter(data.items.at(-1).id);}}>Siguiente</button>
    </div>
  </section>;
}

export function EnigCodeJoin() {
  const { code } = useParams();
  return <Join key={code} code={code} />;
}

function Join({code}) {
  const key = "enigcode:" + code;
  const path = roomJoin(code);
  const [token,setToken] = useState(()=>localStorage.getItem(key));
  const config = {headers:{Authorization:"Bearer "+token}};
  const [room,error,refreshRoom] = useLive(path);
  const [player,playerError,refresh] = useLive(token ? path + "/player" : null,config);
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [submitted,setSubmitted] = useState(null);

  async function join(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await perform(async()=>{
      const {data} = await api.post(path,{
        name:form.get("name"),email:form.get("email"),phone:form.get("phone"),promotions:form.has("promotions"),
      });
      localStorage.setItem(key,data.token);setToken(data.token);refreshRoom();
    });
  }
  async function perform(operation) {
    setBusy(true);setNotice("");
    try { await operation(); }
    catch(err) {setNotice(message(err));}
    finally {setBusy(false);}
  }
  function answer(option) {
    const attempt = player.question.id;
    setSubmitted(attempt);
    perform(async()=>{
      try {
        const {data} = await api.post(path + "/answer",{attempt,option},config);
        setNotice(data.correct ? "¡Correcto! Ya encendiste tu parte del logo." : "Esta vez no. Prueba con otra pregunta.");
      } catch (err) { setSubmitted(null);throw err; }
      finally {refresh();refreshRoom();}
    });
  }
  return <div className="eq-page eq-participant">
    <header className="eq-heading"><LuSparkles aria-hidden="true" /><h1>{room?.title || "EnigCode"}</h1></header>
    {error && <p role="alert">{error}</p>}
    {!room && !error && <p role="status">Abriendo sala…</p>}
    {room && <>
      <Stage room={room} />
      {token && playerError && <p role="alert">{playerError}</p>}
      {notice && <p className="eq-feedback" role="status">{notice}</p>}
      {!token && room.state === "waiting" && <form className="eq-card eq-form" onSubmit={join}>
        <h2>Entrar a la sala</h2>
        <label>Nombre completo<input name="name" autoComplete="name" maxLength={120} required /></label>
        <label>Correo<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <label>Celular (opcional)<input type="tel" name="phone" autoComplete="tel" maxLength={30} /></label>
        <p>Usaremos tus datos para registrarte en la sala y gestionar tu participación.</p>
        <details><summary>Aviso de privacidad</summary>
          <p>iDr.Mind usa los datos que envíes para gestionar tu inscripción, registrar tus respuestas y generar resultados. El anfitrión puede ver tu nombre y desempeño. Tus datos de contacto quedan fuera de la proyección y del panel del anfitrión.</p>
          <p>Si autorizas promociones, podrás retirar tu autorización en esta sala o solicitarlo en <a href="mailto:info@idrmind.com">info@idrmind.com</a>. Usa ese correo también para consultas de privacidad y solicitudes sobre tus datos.</p>
        </details>
        <label className="eq-opt-in"><input type="checkbox" name="promotions" /> Quiero recibir por correo novedades, cursos y promociones de iDr.Mind.</label>
        <button disabled={busy}>{busy ? "Entrando…" : "Entrar a la sala"}</button>
      </form>}
      {token && room.state === "waiting" && <p role="status" className="eq-card">Estás en la sala. El reto comenzará cuando el anfitrión lo inicie.</p>}
      {player?.done && <section className="eq-card"><h2><LuCircleCheck aria-hidden="true" /> Completaste tu reto</h2>{player.explanation && <p>{player.explanation}</p>}</section>}
      {room.state === "playing" && player?.question && !player.done && <section className="eq-card eq-question" key={player.question.id}>
        <h2>{player.question.prompt}</h2>
        <div className="eq-options">{player.question.options.map((option,i)=><button
          key={i} disabled={busy||submitted===player.question.id} onClick={()=>answer(i)}>
          <span aria-hidden="true">{"ABCD"[i]}</span>{option}
        </button>)}</div>
      </section>}
      {room.state === "playing" && player && !player.question && !player.done && <p className="eq-card">No quedan preguntas nuevas para tu sesión. El anfitrión puede cerrar la ronda con los resultados disponibles.</p>}
      {player?.enrolledInPromotions && <button className="eq-secondary" disabled={busy} onClick={()=>perform(async()=>{
        await api.delete(path+"/promotions",config);setNotice("Autorización retirada.");refresh();
      })}>Dejar de recibir promociones</button>}
    </>}
    <Link className="eq-home" to="/">iDr.Mind</Link>
  </div>;
}
