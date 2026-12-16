import {Navigate,Outlet} from 'react-router-dom';
import useSessionAccess from '../hooks/useSessionAccess';
export default function PermissionRoute({page}){
 const {data,error}=useSessionAccess();
 if(!localStorage.getItem('token'))return <Navigate to="/login" replace/>;
 if(error)return <div className="idr-access-status idr-access-status--error" role="alert"><p>No se pudieron consultar los permisos.</p><button type="button" onClick={() => window.location.reload()}>Volver a intentar</button></div>;
 if(!data)return <p className="idr-access-status" role="status">Comprobando permisos…</p>;
 return data.pages?.[page]===true?<Outlet context={data}/>:<Navigate to="/home" replace/>;
}
