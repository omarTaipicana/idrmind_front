import { LuCreditCard, LuRotateCcw } from "react-icons/lu";
import ModuleSections from "../components/shared/ModuleSections";
import {useEffect,useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import axios from 'axios';
import getConfigToken from '../services/getConfigToken';
import RefundPanel from '../components/affiliates/RefundPanel';
import ValidacionPago from './ValidacionPago';
import { PaymentHistoryDialog } from './AuditLogs';
const base=import.meta.env.VITE_API_URL;
function LimitedPayments({permissions=[],canAudit=false}){
 const [showRefunds,setShowRefunds]=useState(false);
 const [type, setType] = useState("curso");
 const [history, setHistory] = useState(null);
 const has=code=>permissions.includes(`payments.${code}`);
 const [rows,setRows]=useState(null),[error,setError]=useState(''),[page,setPage]=useState(0),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[edit,setEdit]=useState(null),[message,setMessage]=useState('');
 useEffect(()=>{let live=true;setRows(null);axios.get(`${base}/pagos`,{...getConfigToken(),params:{tipoPago:type}}).then(({data})=>{if(live){if(!Array.isArray(data))throw Error('Respuesta inválida');setRows(data);}}).catch(()=>{if(live)setError('No se pudieron consultar los pagos.');});return()=>{live=false;};},[revision,type]);
 const mutate=async(p,action,data)=>{if(busy)return;setBusy(true);setError('');setMessage('');try{const url=`${base}/pagos/${encodeURIComponent(p.id)}`;if(action==='update')await axios.put(url,data,getConfigToken());else await axios.post(`${url}/${action}`,{},getConfigToken());setEdit(null);setMessage('Operación realizada correctamente.');setRevision(n=>n+1);}catch(e){setError(e.response?.data?.message||'No se pudo realizar la operación.');}finally{setBusy(false);}};
 const archive=p=>{if(window.confirm(p.confirmacion===false?'¿Restaurar este pago?':'¿Archivar este pago?'))mutate(p,'update',{confirmacion:p.confirmacion===false});};
 const issue=(p,action)=>{if(window.confirm('¿Confirmas la emisión? Se utilizará el proceso habitual del sistema.'))mutate(p,action);};
 const editable=has('update'), canArchive=has('archive'), canValidate=has('validate'), canRefund=has('refund'), canCert=has('issue_certificate'),canDiagnosis=has('issue_diagnosis');
 return <section className="idr-limited-payments"><h1>{editable||canValidate||canArchive||canRefund||canCert||canDiagnosis?'Gestión de pagos':'Consulta de pagos'}</h1>{canRefund && <ModuleSections label="Gestión de pagos"
  sections={[[false, "Pagos", LuCreditCard], [true, "Devoluciones", LuRotateCcw]]}
  selected={showRefunds} onSelect={setShowRefunds} />}
 {canRefund&&showRefunds?<RefundPanel canManage />:<>{history && canAudit && <PaymentHistoryDialog key={history} paymentId={history} onClose={() => setHistory(null)} />}
 <div className="idr-table-switch" role="group" aria-label="Tipo de pago">
   {[["curso","Certificados"],["test_psicometrico","Test"]].map(([key,label]) => <button type="button" key={key}
     aria-pressed={type===key} disabled={busy} onClick={() => {
       if (type===key) return;
       setRows(null); setEdit(null); setPage(0); setType(key);
     }}>{label}</button>)}
 </div>{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}{edit&&editable&&<form onSubmit={e=>{e.preventDefault();if(!window.confirm('¿Guardar los cambios de este pago?'))return;const {id,verified,...data}=edit;mutate({id},'update',{...data,valorDepositado:Number(data.valorDepositado)});}}><h2>Editar pago</h2><label>Valor <input required type="number" min="0" step="0.01" value={edit.valorDepositado} onChange={e=>setEdit({...edit,valorDepositado:e.target.value})}/></label> <label>Entidad <input required={edit.verified} value={edit.entidad} onChange={e=>setEdit({...edit,entidad:e.target.value})}/></label> <label>ID depósito <input required={edit.verified} value={edit.idDeposito} onChange={e=>setEdit({...edit,idDeposito:e.target.value})}/></label> <label>Observación <input value={edit.observacion} onChange={e=>setEdit({...edit,observacion:e.target.value})}/></label> <button disabled={busy} type="submit">Guardar</button> <button type="button" disabled={busy} onClick={()=>setEdit(null)}>Cancelar</button></form>}{!rows?<p>{error?'Consulta no disponible.':'Cargando…'}</p>:<><p>{rows.length} registros</p><div className="idr-limited-payments__table" role="region" aria-label="Pagos registrados" tabIndex={0}><table className="secTable idr-polished-table"><thead><tr><th>{type==="curso"?"Curso":"Test"}</th><th>Valor depositado</th><th>Verificado</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{rows.slice(page*25,page*25+25).map(p=><tr key={p.id}><td>{p.curso}</td><td>{p.valorDepositado}</td><td>{p.verificado===true?'Sí':p.verificado===false?'No':'—'}</td><td>{p.createdAt?new Date(p.createdAt).toLocaleDateString('es-EC'):'—'}</td><td>{p.confirmacion===false?'Archivado':'Activo'}</td><td>{canAudit&&<button type="button" className="idr-history-trigger" onClick={()=>setHistory(p.id)}>Historial</button>} {editable&&p.confirmacion!==false&&<button disabled={busy} onClick={()=>setEdit({id:p.id,valorDepositado:p.valorDepositado??'',entidad:p.entidad??'',idDeposito:p.idDeposito??'',verified:!!p.verificado,observacion:p.observacion??''})}>Editar</button>} {canValidate&&p.confirmacion!==false&&<button disabled={busy} onClick={()=>{
   const verificado=!p.verificado;
   if(window.confirm(verificado?'¿Validar este pago?':'¿Retirar la validación de este pago?'))mutate(p,'update',{verificado});
 }}> {p.verificado?'Retirar validación':'Validar'} </button>} {canArchive&&<button disabled={busy} onClick={()=>archive(p)}>{p.confirmacion===false?'Restaurar':'Archivar'}</button>} {type==="curso"&&canCert&&p.confirmacion!==false&&p.verificado&&p.cert_emp==='true'&&!p.certificadoEmp&&<button disabled={busy} onClick={()=>issue(p,'certificado')}>Certificar</button>} {canDiagnosis&&p.confirmacion!==false&&p.verificado&&p.tipoPago==='test_psicometrico'&&p.psychometricEvaluationId&&!p.resultadoPsicometrico?.resultadoGenerado&&<button disabled={busy} onClick={()=>issue(p,'resultado-psicometrico')}>Emitir diagnóstico</button>}</td></tr>)}</tbody></table></div><button disabled={!page||busy} onClick={()=>setPage(p=>p-1)}>Anterior</button><button disabled={(page+1)*25>=rows.length||busy} onClick={()=>setPage(p=>p+1)}>Siguiente</button></>}</>}</section>;
}
export default function PaymentAccessPage(){const access=useOutletContext();return access?.pages?.paymentManagement?<ValidacionPago access={access}/>:<LimitedPayments permissions={access?.permissions} canAudit={access?.pages?.auditLogs}/>;}
