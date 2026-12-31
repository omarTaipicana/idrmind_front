import { Outlet, Navigate, useLocation } from "react-router-dom";

const ProtectedRoutes = () => {
  const { pathname } = useLocation();
  if (localStorage.getItem("token")) {
    return <Outlet />;
  } else {
    return <Navigate to={["/arkanum", "/enigcode", "/couch"].includes(pathname) ? "/login?destino=" + pathname.slice(1) : "/login"} replace />;
  }
};

export default ProtectedRoutes;
