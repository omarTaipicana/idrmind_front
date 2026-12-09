import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import getConfigToken from "../services/getConfigToken";

const states = {
  pendiente_pago:"Pendiente de habilitación",
  pago_validado:"Por iniciar",
  habilitada:"Por iniciar",
  en_progreso:"En progreso",
  completada:"Completado",
  anulada:"Anulado",
};
const date = new Intl.DateTimeFormat("es-EC",{dateStyle:"medium",timeZone:"America/Guayaquil"});

export default function MyDiagnostics() {
  const [page,setPage] = useState(1);
  const [retry,setRetry] = useState(0);
  const [data,setData] = useState(null);
  const [error,setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    axios.get(`${import.meta.env.VITE_API_URL}/psychometric/me`,{
      ...getConfigToken(),params:{page},signal:controller.signal,
    }).then(({data})=>{
      if (!controller.signal.aborted) setData(data);
    }).catch(()=>{
      if (!controller.signal.aborted) setError("No se pudieron consultar tus diagnósticos.");
    });
    return ()=>controller.abort();
  },[page,retry]);

  return <section className="homeCard">
    <div className="homeCardHeader"><h2 className="homeTitle">Mis diagnósticos</h2></div>
    {error ? <><p role="alert">{error}</p><button type="button" onClick={()=>setRetry(value=>value+1)}>Reintentar</button></> :
      !data ? <p role="status">Cargando diagnósticos…</p> :
      data.items.length===0 ? <p>{page===1 ? "Todavía no tienes diagnósticos registrados." : "No hay diagnósticos en esta página."}</p> :
      <ul className="homeDataGrid">{data.items.map(item=><li className="homeDataItem" key={item.id}>
        <span className="homeDataLabel">Diagnóstico {item.numeroEvaluacion}</span>
        <strong className="homeDataValue">{item.testName || "Diagnóstico psicométrico"}</strong>
        <p><strong>Estado:</strong> {states[item.estado] || "Estado por confirmar"}</p>
        {item.fechaFinalizacion && <p>Completado el {date.format(new Date(item.fechaFinalizacion))}</p>}
        {item.resultStatus==="pending_authorization" && <p>Resultado pendiente de pago o autorización.</p>}
        {item.resultStatus==="pending_release" && <p>Pago o autorización confirmado. Resultado pendiente de liberación.</p>}
        {item.resultStatus==="available" && <Link to={`/home/diagnosticos/${encodeURIComponent(item.id)}`}>Ver resultado</Link>}
      </li>)}</ul>}
    {data && (page>1||data.hasMore) && <nav aria-label="Páginas de diagnósticos">
      <button type="button" onClick={()=>setPage(page-1)} disabled={page===1}>Anterior</button>
      <span> Página {page} </span>
      <button type="button" onClick={()=>setPage(page+1)} disabled={!data.hasMore}>Siguiente</button>
    </nav>}
  </section>;
}
