import {Navigate,Outlet} from 'react-router-dom';
import useSessionAccess from '../hooks/useSessionAccess';
export default function PermissionRoute({page}){
 const {data,error}=useSessionAccess();
 if(!localStorage.getItem('token'))return <Navigate to="/login" replace/>;
 if(error)return <p role="alert">No se pudieron consultar los permisos. Recarga la página.</p>;
 if(!data)return <p>Comprobando permisos…</p>;
 return data.pages?.[page]===true?<Outlet context={data}/>:<Navigate to="/home" replace/>;
}
