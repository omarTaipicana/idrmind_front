import ModuleSections from "../components/shared/ModuleSections";
import { LuShieldCheck, LuUserCheck, LuHistory } from "react-icons/lu";
import {useEffect,useState} from 'react';
import axios from 'axios';
import {useSearchParams} from 'react-router-dom';
import getConfigToken from '../services/getConfigToken';
import './RbacAdmin.css';
const base=import.meta.env.VITE_API_URL+'/rbac';
const api=(method,path,data)=>axios({method,url:base+path,data,...getConfigToken()}).then(r=>r.data);
const labels={couch:"Herramientas Coach",enigcode:'EnigCode',host:'Crear y gestionar salas propias',manage_bank:'Administrar banco de preguntas',manage_contacts:'Consultar autorizaciones de correo',arkanum:'ARKANUM – Libros',users:'Usuarios',roles:'Roles',courses:'Cursos',enrollments:'Inscripciones',payments:'Pagos',certificates:'Certificados',psychometric:'Diagnósticos',affiliates:'Afiliados',organizations:'Empresas y secciones',billing:'Facturación',audit:'Auditoría',coupons:'Cupones',issue_certificate:'Emitir certificado',dashboard:'Dashboard',settings:'Configuración',read:'Consultar',create:'Crear',update:'Editar',delete:'Eliminar',manage:'Gestionar',validate:'Validar',archive:'Archivar y restaurar',refund:'Gestionar devoluciones',assign_roles:'Asignar roles'};
const label=x=>labels[x]||x;
const blank=()=>({name:'',active:true,permissions:[]});
function PermissionModule({ title, permissions, selected, onChange }) {
 const codes = permissions.map(permission => permission.code);
 const count = codes.filter(code => selected.includes(code)).length;
 const all = count === codes.length;

 return (
  <details className="rbac-group rbac-permission-group">
   <summary><span>{title}</span><small>{count} de {codes.length} permisos</small></summary>
   <label>
    <input type="checkbox" checked={all}
      ref={input => { if (input) input.indeterminate = count > 0 && !all; }}
      onChange={event => onChange(event.target.checked
       ? [...new Set([...selected, ...codes])]
       : selected.filter(code => !codes.includes(code)))} />
    Seleccionar todos los permisos del módulo
   </label>
   <div className="rbac-options">
    {permissions.map(permission => (
     <label key={permission.code}>
      <input type="checkbox" checked={selected.includes(permission.code)}
        onChange={event => onChange(event.target.checked
         ? [...selected, permission.code]
         : selected.filter(code => code !== permission.code))} />
      {label(permission.action)}
     </label>
    ))}
   </div>
  </details>
 );
}

export default function RbacAdmin(){
 const [params]=useSearchParams();
 const selectedUser=params.get('usuario');
 const selectedHistory=params.get('historial');
 const [catalog,setCatalog]=useState(null),[tab,setTab]=useState('roles'),[role,setRole]=useState(blank),[search,setSearch]=useState(''),[results,setResults]=useState(null),[user,setUser]=useState(null),[audit,setAudit]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const run=async fn=>{setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e.response?.status===403?'Acceso exclusivo del administrador principal.':e.response?.data?.message||'No se pudo completar la operación.');}finally{setBusy(false);}};
 const refresh=async()=>setCatalog(await api('get','/catalog'));
 const loadUsers=async(page=1)=>{setUser(null);setResults(await api('get',`/users?search=${encodeURIComponent(search)}&page=${page}`));};
 useEffect(()=>{run(async()=>{
  await refresh();
  if(selectedUser){
   setTab('users');
   await loadUsers();
   setUser(await api('get',`/users/${encodeURIComponent(selectedUser)}`));
  }else if(selectedHistory){
   setTab('audit');
   setAudit(await api('get',`/audit?userId=${encodeURIComponent(selectedHistory)}`));
  }
 });},[selectedUser,selectedHistory]);
 const groups=Object.entries((catalog?.permissions||[]).reduce((a,p)=>{(a[p.module]??=[]).push(p);return a;},{}));
 const toggle=(list,value,on)=>on?[...new Set([...list,value])]:list.filter(x=>x!==value);
 const changeTab=t=>run(async()=>{setTab(t);if(t==='users')await loadUsers();if(t==='audit')setAudit(await api('get','/audit'));});
 const saveRole=e=>{e.preventDefault();run(async()=>{const {name,active,permissions}=role;const result=await api(role.id?'put':'post',role.id?`/roles/${role.id}`:'/roles',{name,active,permissions});const fresh=await api('get','/catalog');setCatalog(fresh);setRole(fresh.roles.find(r=>String(r.id)===String(result.id))||blank());setNotice('Rol guardado.');});};
 const saveUser=()=>run(async()=>{await api('put',`/users/${user.id}`,{roles:user.roles,permissions:user.permissions});setUser(await api('get',`/users/${user.id}`));setNotice('Asignaciones guardadas.');});
 return <section className="rbac-page"><header className="rbac-heading"><h1>Roles y permisos</h1><p>Configura los permisos por módulo, asigna roles a usuarios y consulta el historial. Algunas operaciones todavía requieren el perfil histórico.</p></header>{error&&<p role="alert" className="rbac-error">{error}</p>}{notice&&<p role="status" className="rbac-notice">{notice}</p>}{!catalog?<button disabled={busy} onClick={()=>run(refresh)}> {busy?'Cargando…':'Reintentar'}</button>:<><ModuleSections label="Administración de accesos" sections={[["roles", "Roles y permisos", LuShieldCheck], ["users", "Asignaciones", LuUserCheck], ["audit", "Historial", LuHistory]]} selected={tab} onSelect={changeTab} disabled={busy} /><fieldset disabled={busy} aria-busy={busy}>
 {tab==='roles'&&<div className="rbac-layout"><aside aria-label="Roles disponibles"><button type="button" className="rbac-create" onClick={()=>setRole(blank())}>+ Crear rol</button>{catalog.roles.map(r=><button key={r.id} aria-pressed={String(role.id)===String(r.id)} onClick={()=>setRole({...r,permissions:[...r.permissions]})}>{r.name} {!r.active?'(Inactivo)':''}</button>)}</aside><form onSubmit={saveRole}><h2>{role.id?'Editar rol':'Nuevo rol'}</h2><label>Nombre<input required maxLength={120} value={role.name} onChange={e=>setRole({...role,name:e.target.value})}/></label><label><input type="checkbox" checked={role.active} onChange={e=>setRole({...role,active:e.target.checked})}/> Activo</label>{groups.map(([module, permissions]) => (
  <PermissionModule key={module} title={label(module)} permissions={permissions} selected={role.permissions}
    onChange={permissions => setRole(previous => ({ ...previous, permissions }))} />
 ))}<button type="submit">Guardar rol</button></form></div>}
 {tab==='users'&&<><form className="rbac-search" onSubmit={e=>{e.preventDefault();run(()=>loadUsers());}}><input aria-label="Buscar usuarios" placeholder="Nombre o correo" value={search} onChange={e=>setSearch(e.target.value)}/><button>Buscar</button></form><div className="rbac-layout"><aside aria-label="Resultados de usuarios">{results?.users.length === 0 && <p className="rbac-empty">No se encontraron usuarios.</p>}{results?.users.map(u=><button key={u.id} onClick={()=>run(async()=>setUser(await api('get',`/users/${u.id}`)))}>{u.firstName} {u.lastName}<small>{u.email}</small></button>)}{results&&<div><button disabled={results.page<=1} onClick={()=>run(()=>loadUsers(results.page-1))}>Anterior</button> {results.page} / {Math.max(1,Math.ceil(results.total/25))} <button disabled={results.page*25>=results.total} onClick={()=>run(()=>loadUsers(results.page+1))}>Siguiente</button></div>}</aside>{user&&<fieldset disabled={user.protected}><h2>{user.firstName} {user.lastName}</h2>{user.protected&&<p>Cuenta principal protegida.</p>}<h3>Roles asignados</h3>{catalog.roles.map(r=><label key={r.id}><input type="checkbox" checked={user.roles.includes(String(r.id))} onChange={e=>setUser({...user,roles:toggle(user.roles,String(r.id),e.target.checked)})}/>{r.name} {!r.active?'(Inactivo)':''}</label>)}<h3>Excepciones individuales</h3>{groups.map(([m,ps])=><div className="rbac-group" key={m}><h3>{label(m)}</h3>{ps.map(p=>{const v=user.permissions.find(x=>x.permission_code===p.code);return <label className="rbac-select" key={p.code}>{label(p.action)}<select value={v?String(v.allowed):'inherit'} onChange={e=>{const value=e.target.value;setUser({...user,permissions:[...user.permissions.filter(x=>x.permission_code!==p.code),...(value==='inherit'?[]:[{permission_code:p.code,allowed:value==='true'}])]});}}><option value="inherit">Heredar</option><option value="true">Conceder</option><option value="false">Denegar</option></select></label>;})}</div>)}<button onClick={saveUser}>Guardar asignaciones</button></fieldset>}</div></>}
 {tab==='audit'&&<div>{audit.map(a=><details key={a.id}><summary>{new Date(a.created_at).toLocaleString()} — {a.action} — {a.firstName||'Sistema'} {a.lastName||''}</summary><pre>{JSON.stringify(a.details,null,2)}</pre></details>)}{!audit.length&&<p>Sin registros.</p>}</div>}
 </fieldset></>}</section>;
}
