import { PreferenceControls } from "./preferences/Preferences";
import PermissionRoute from "./routes/PermissionRoute";
import PaymentAccessPage from "./pages/PaymentAccessPage";
import RbacAdmin from "./pages/RbacAdmin";
import AffiliatePortal from "./pages/AffiliatePortal";
import AffiliateAdmin from "./pages/AffiliateAdmin";
import AffiliateReferralCapture from "./components/AffiliateReferralCapture";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import {
  Fragment,
  useEffect,
} from "react";

import "./App.css";
import "./Platform.css";
import SessionActivityManager from "./components/shared/SessionActivityManager";

/* =========================================================
   PÁGINAS GENERALES
========================================================= */

import LandingPage from "./pages/LandingPage";
import Login from "./pages/auth/Login";
import Home from "./pages/Home";
import Register from "./pages/auth/Register";
import Verify from "./pages/auth/Verify";
import ResetPasswordSendEmail from "./pages/auth/ResetPasswordSendEmail";
import ChangePassword from "./pages/auth/ChangePassword";


import Dashboard from "./pages/Dashboard";
import Secretaria from "./pages/Secretaria";
import UserEdit from "./pages/UserEdit";
import CertificateRules from "./pages/CertificateRules";
import CertificatePayment from "./pages/CertificatePayment";
import AdministrativeLayout from "./components/shared/AdministrativeLayout";
import AuditLogs from "./pages/AuditLogs";
import UserDirectory from "./pages/UserDirectory";
import ParticipantRecord from "./pages/ParticipantRecord";
import CouponAccessPage from "./pages/CouponAccessPage";

import EvaluacionDocente from "./pages/EvaluacionDocente";
import EvaluacionCurso from "./pages/EvaluacionCurso";

/* =========================================================
   COMPONENTES COMPARTIDOS
========================================================= */

import Alert from "./components/shared/Alert";
import PrincipalHeader from "./components/shared/PrincipalHeader";
import Footer from "./components/shared/Footer";

/* =========================================================
   FORMULARIOS
========================================================= */

import RegistroAlumnos from "./components/Formularios/RegistroAlumnos";

import {
  RegistroPagos,
} from "./components/Formularios/RegistroPagos";

/* =========================================================
   RUTAS PROTEGIDAS
========================================================= */

import EnigCode, { EnigCodeJoin } from "./pages/EnigCode";
import Arkanum from "./pages/Arkanum";
import ProtectedRoutes from "./routes/ProtectedRoutes";



import SuperAdminProtectedRoute from "./routes/SuperAdminProtectedRoute";

/* =========================================================
   CURSOS / SERVICIOS
========================================================= */

import CursoInfo from "./components/Cursos/CursoInfo";

import Ipel from "./components/Servicios/Ipel";
import Ipp from "./components/Servicios/Ipp";
import Capacitaciones from "./components/Servicios/Capacitaciones";
import Membresias from "./components/Servicios/Membresias";
import Franquicias from "./components/Servicios/Franquicias";
import SistemaDeEvaluacion from "./components/Servicios/SistemaDeEvaluacion";

/* =========================================================
   PROYECTO PENSAR
========================================================= */

import ProyectoPensarRegistro from "./pages/ProyectoPensarRegistro";
import ProyectoPensarTest from "./pages/ProyectoPensarTest";
import ProyectoPensarPago from "./pages/ProyectoPensarPago";
import ProyectoPensarResultado from "./pages/ProyectoPensarResultado";
import ProyectoPensarResultadoAdmin from "./pages/ProyectoPensarResultadoAdmin";
import ProyectoPensarPdfPreview from "./pages/ProyectoPensarPdfPreview";
import PsychometricCompanyResults from "./pages/PsychometricCompanyResults";
import PsychometricCompanyParticipantResult from "./pages/PsychometricCompanyParticipantResult";
import PsychometricCompanyPdfPreview from "./pages/PsychometricCompanyPdfPreview";

/* =========================================================
   APP
========================================================= */

const App = () => {
  const location =
    useLocation();

  /* =======================================================
     RUTAS PÚBLICAS INDEPENDIENTES
     
     Estas páginas llegan principalmente desde enlaces
     enviados por correo.

     No deben cargar:
     - PrincipalHeader
     - Footer
     - lógica de autenticación del header
  ======================================================= */

  const publicStandaloneRoutes = [
    "/enigcode/entrar/",
    "/test-psicotecnico/",
    "/pago-test/",
    "/pago-certificado/",
    "/resultado-psicometrico/",
    "/resultados-empresa/",
  ];

  const isStandalonePublicPage =
    publicStandaloneRoutes.some(
      (route) =>
        location.pathname.startsWith(
          route,
        ),
    );

  /* =======================================================
     HEADER
  ======================================================= */

  const isAdministrativePage = /^\/admin\/(usuarios(?:\/[^\/]+\/expediente)?|empresas|cupones|roles|auditoria|requisitos-certificacion)\/?$/i.test(location.pathname);
  const isPlatformPage = isAdministrativePage ||
    (location.pathname === "/afiliados" && Boolean(localStorage.getItem("token"))) ||
    /^\/(?:home(?:\/diagnosticos\/[^/]+)?|dashboard|secre|validacion|edit_user|evaluacion-docente|admin-afiliados|evaluacion\/[^/]+|evaluar-curso\/[^/]+|resultado-psicometrico-admin\/[^/]+|resultado-psicometrico-pdf-preview\/[^/]+|psychometric-company-pdf-preview\/[^/]+)\/?$/i.test(location.pathname);
  const showHeader =
    location.pathname !== "/" &&
    !isStandalonePublicPage;

  const RouteLayout = isPlatformPage && localStorage.getItem("token")
    ? AdministrativeLayout
    : Fragment;

  /* =======================================================
     SCROLL AL CAMBIAR DE RUTA
  ======================================================= */

  useEffect(() => {
    window.scrollTo(
      0,
      0,
    );
  }, [
    location.pathname,
  ]);

  /* =======================================================
     COMUNICACIÓN CON REACT NATIVE
  ======================================================= */

  useEffect(() => {
    window.__RN_LOGOUT__ =
      () => {
        try {
          window.ReactNativeWebView?.postMessage(
            JSON.stringify({
              type:
                "LOGOUT",
            }),
          );
        } catch {
          // No hacer nada
          // si no estamos dentro
          // de React Native.
        }
      };

    return () => {
      delete window.__RN_LOGOUT__;
    };
  }, []);

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className={isPlatformPage ? "idr-app idr-platform" : "idr-app"}>
      <SessionActivityManager />
      <AffiliateReferralCapture />
      {/* =================================================
          HEADER
      ================================================= */}

      {showHeader && <PrincipalHeader />}
      {isStandalonePublicPage && !location.pathname.startsWith("/test-psicotecnico/") && <div className="idr-standalone-preferences"><PreferenceControls /></div>}

      {/* =================================================
          CONTENIDO PRINCIPAL
      ================================================= */}

      <main
        className={
          showHeader
            ? "app-main app-main--with-header"
            : "app-main"
        }
      >
        <RouteLayout>
        <Routes>
          <Route path="/enigcode/entrar/:code" element={<EnigCodeJoin />} />
          <Route path="/pago-certificado/:token" element={<CertificatePayment />} />
            <Route element={<PermissionRoute page="certificateRules"/>}>
              <Route path="/admin/requisitos-certificacion" element={<CertificateRules />} />
            </Route>
            <Route element={<PermissionRoute page="auditLogs"/>}>
              <Route path="/admin/auditoria" element={<AuditLogs />} />
            </Route>
            <Route element={<PermissionRoute page="users"/>}>
              <Route path="/admin/usuarios" element={<UserDirectory />} />
              <Route path="/admin/usuarios/:id/expediente" element={<ParticipantRecord />} />
            </Route>
            <Route element={<PermissionRoute page="coupons"/>}>
              <Route path="/admin/cupones" element={<CouponAccessPage />} />
            </Route>
            <Route element={<PermissionRoute page="organizations"/>}>
              <Route path="/admin/empresas" element={<UserEdit organizationsOnly />} />
            </Route>
            <Route element={<PermissionRoute page="principal"/>}>
              <Route path="/admin/roles" element={<RbacAdmin />} />
            </Route>
          <Route path="/afiliados" element={<AffiliatePortal/>}/>
          <Route element={<PermissionRoute page="affiliates"/>}><Route path="/admin-afiliados" element={<AffiliateAdmin/>}/></Route>
          {/* =============================================
              LANDING
          ============================================= */}

          <Route
            path="/"
            element={
              <LandingPage />
            }
          />

          {/* =============================================
              SERVICIOS
          ============================================= */}

          <Route
            path="/servicios/ipel"
            element={<Ipel />}
          />

          <Route
            path="/servicios/ipp"
            element={<Ipp />}
          />

          <Route
            path="/servicios/capacitaciones"
            element={
              <Capacitaciones />
            }
          />

          <Route
            path="/servicios/membresias"
            element={
              <Membresias />
            }
          />

          <Route
            path="/servicios/franquicias"
            element={
              <Franquicias />
            }
          />

          <Route
            path="/servicios/sistema_evaluación"
            element={
              <SistemaDeEvaluacion />
            }
          />

          {/* =============================================
              AUTENTICACIÓN
          ============================================= */}

          <Route
            path="/register"
            element={
              <Register />
            }
          />

          <Route
            path="/verify/:code"
            element={
              <Verify />
            }
          />

          <Route path="/verify-invitation/:affiliateInvitation/:code" element={<Verify />} />

          <Route
            path="/reset_password"
            element={
              <ResetPasswordSendEmail />
            }
          />

          <Route
            path="/reset_password/:code"
            element={
              <ChangePassword />
            }
          />

          <Route
            path="/login"
            element={
              <Login />
            }
          />

          {/* =============================================
              INSCRIPCIÓN / PAGOS TRADICIONALES
          ============================================= */}

          <Route
            path="/register_discente/:code"
            element={
              <RegistroAlumnos />
            }
          />

          <Route
            path="/register_pago/:code"
            element={
              <RegistroPagos />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              REGISTRO PÚBLICO
          ============================================= */}

          <Route
            path="/proyectopensar"
            element={
              <ProyectoPensarRegistro />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              REALIZAR TEST POR TOKEN
              PÚBLICO / SIN LOGIN
          ============================================= */}

          <Route
            path="/test-psicotecnico/:token"
            element={
              <ProyectoPensarTest />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              REGISTRAR PAGO POR TOKEN
              PÚBLICO / SIN LOGIN
          ============================================= */}

          <Route
            path="/pago-test/:token"
            element={
              <ProyectoPensarPago />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              RESULTADO PÚBLICO POR TOKEN
          ============================================= */}

          <Route
            path="/resultado-psicometrico/:token"
            element={
              <ProyectoPensarResultado />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              RESULTADOS EMPRESARIALES PÚBLICOS
              POR TOKEN DE EMPRESA
          ============================================= */}

          <Route
            path="/resultados-empresa/:token"
            element={
              <PsychometricCompanyResults />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              RESULTADO INDIVIDUAL DESDE EMPRESA

              El backend valida que la evaluación
              pertenezca a la empresa del token.
          ============================================= */}

          <Route
            path="/resultados-empresa/:token/participante/:evaluationId"
            element={
              <PsychometricCompanyParticipantResult />
            }
          />

          {/* =============================================
              PROYECTO PENSAR
              RESULTADO ADMINISTRATIVO
              
              Esta ruta NO es standalone pública.
              Conserva header y sesión administrativa.
          ============================================= */}

          <Route element={<PermissionRoute page="psychometric"/>}>
          <Route
            path="/resultado-psicometrico-admin/:evaluationId"
            element={
              <ProyectoPensarResultadoAdmin />
            }
          />

          <Route
            path="/resultado-psicometrico-pdf-preview/:evaluationId"
            element={
              <ProyectoPensarPdfPreview />
            }
          />

          <Route
            path="/psychometric-company-pdf-preview/:empresaId"
            element={<PsychometricCompanyPdfPreview />}
          />


          </Route>

          {/* =============================================
              CURSOS
          ============================================= */}

          <Route
            path="/curso/:code"
            element={
              <CursoInfo />
            }
          />

          {/* =============================================
              RUTAS PROTEGIDAS
          ============================================= */}

          <Route
            element={
              <ProtectedRoutes />
            }
          >
            {/* ===========================================
                HOME
            =========================================== */}

            <Route
              path="/enigcode"
              element={<EnigCode />}
            />

            <Route
              path="/couch"
              element={<Arkanum key="couch" library="couch" />}
            />

            <Route
              path="/arkanum"
              element={<Arkanum key="arkanum" />}
            />

            <Route
              path="/home/diagnosticos/:evaluationId"
              element={<ProyectoPensarResultado account />}
            />

            <Route
              path="/home"
              element={
                <Home />
              }
            />

            {/* ===========================================
                EVALUACIÓN CURSO
            =========================================== */}

            <Route
              path="/evaluacion/:inscripcionId"
              element={
                <EvaluacionCurso />
              }
            />

            <Route
              path="/evaluar-curso/:token"
              element={
                <EvaluacionCurso />
              }
            />

            <Route path="/instituto" element={<Navigate to="/home" replace />} />

            {/* ===========================================
                SECRETARÍA
            =========================================== */}

            <Route element={<PermissionRoute page="secretary"/>}><Route path="/secre" element={<Secretaria/>}/></Route>
            <Route element={<PermissionRoute page="payments"/>}><Route path="/validacion" element={<PaymentAccessPage/>}/></Route>
            <Route element={<PermissionRoute page="dashboard"/>}><Route path="/dashboard" element={<Dashboard/>}/></Route>
            <Route element={<SuperAdminProtectedRoute/>}>
              <Route path="/edit_user" element={<UserEdit/>}/>
              <Route path="/evaluacion-docente" element={<EvaluacionDocente/>}/>
            </Route>
          </Route>
        </Routes>
        </RouteLayout>
      </main>

      {/* =================================================
          FOOTER

          No se monta en:
          - test psicotécnico
          - pago psicométrico
          - resultado público
      ================================================= */}

      {!isStandalonePublicPage && !isAdministrativePage && (
        <Footer />
      )}

      {/* =================================================
          ALERTAS GLOBALES
      ================================================= */}

      <Alert platform={isPlatformPage} />
    </div>
  );
};

export default App;