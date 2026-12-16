import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";

export default function InstitutoProtectedRoute() {
  const [, , , loggedUser, , , , , , , , , , user] = useAuth();
  const [status, setStatus] = useState("loading");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    loggedUser((error) => {
      if (active) setStatus([401, 403].includes(error.response?.status) ? "expired" : "error");
    }).then((success) => {
      if (active && success) setStatus("ready");
    });
    return () => { active = false; };
  }, [revision]);

  if (status === "expired") return <Navigate to="/login" replace />;
  if (status === "error") return (
    <div className="idr-access-status idr-access-status--error" role="alert">
      <p>No se pudo conectar con el servidor para abrir Instituto.</p>
      <button type="button" onClick={() => {
        setStatus("loading");
        setRevision(value => value + 1);
      }}>Reintentar</button>
    </div>
  );
  if (status === "loading" || !user) return <p className="idr-access-status" role="status">Comprobando acceso a Instituto…</p>;
  return user.isSuperAdmin === true || user.role?.startsWith("instituto")
    ? <Outlet context={user} />
    : <Navigate to="/home" replace />;
}
