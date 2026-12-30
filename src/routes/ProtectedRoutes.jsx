import { Outlet, Navigate, useLocation } from "react-router-dom";

const ProtectedRoutes = () => {
  const { pathname } = useLocation();
  if (localStorage.getItem("token")) {
    return <Outlet />;
  } else {
    return <Navigate to={pathname === "/arkanum" ? "/login?destino=arkanum" : "/login"} replace />;
  }
};

export default ProtectedRoutes;
