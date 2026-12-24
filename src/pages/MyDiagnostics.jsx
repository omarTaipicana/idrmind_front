import { usePreferences, useTranslation } from "../preferences/Preferences";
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

export default function MyDiagnostics() {
  const t = useTranslation();
  const { language } = usePreferences();
  const date = new Intl.DateTimeFormat(language === "es" ? "es-EC" : language, {
    dateStyle: "medium", timeZone: "America/Guayaquil",
  });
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
    <div className="homeCardHeader"><h2 className="homeTitle">{t("Mis diagnósticos")}</h2></div>
    {error ? <><p role="alert">{t(error)}</p><button type="button" onClick={()=>setRetry(value=>value+1)}>{t("Reintentar")}</button></> :
      !data ? <p role="status">{t("Cargando diagnósticos…")}</p> :
      data.items.length===0 ? <p>{t(page===1 ? "Todavía no tienes diagnósticos registrados." : "No hay diagnósticos en esta página.")}</p> :
      <ul className="homeDataGrid">{data.items.map(item=><li className="homeDataItem" key={item.id}>
        <span className="homeDataLabel">{t("Diagnóstico {number}", {number: item.numeroEvaluacion})}</span>
        <strong className="homeDataValue">{item.testName || t("Diagnóstico psicométrico")}</strong>
        <p><strong>{t("Estado")}:</strong> {t(states[item.estado] || "Estado por confirmar")}</p>
        {item.fechaFinalizacion && <p>{t("Completado el {date}", {date: date.format(new Date(item.fechaFinalizacion))})}</p>}
        {item.resultStatus==="pending_authorization" && <p>{t("Resultado pendiente de pago o autorización.")}</p>}
        {item.resultStatus==="pending_release" && <p>{t("Pago o autorización confirmado. Resultado pendiente de liberación.")}</p>}
        {item.resultStatus==="available" && <Link to={`/home/diagnosticos/${encodeURIComponent(item.id)}`}>{t("Ver resultado")}</Link>}
      </li>)}</ul>}
    {data && (page>1||data.hasMore) && <nav aria-label={t("Páginas de diagnósticos")}>
      <button type="button" onClick={()=>setPage(page-1)} disabled={page===1}>{t("Anterior")}</button>
      <span> {t("Página {number}", {number: page})} </span>
      <button type="button" onClick={()=>setPage(page+1)} disabled={!data.hasMore}>{t("Siguiente")}</button>
    </nav>}
  </section>;
}
