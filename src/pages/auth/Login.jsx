import { useTranslation } from "../../preferences/Preferences";
import { LuArrowRight, LuEye, LuEyeOff } from "react-icons/lu";
import GoogleButton from "../../components/shared/GoogleButton";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import useAuth from "../../hooks/useAuth";
import { useDispatch } from "react-redux";
import { showAlert } from "../../store/states/alert.slice";
import { EmailCodeForm } from "./AccountSecurity";
import IsLoading from "../../components/shared/isLoading";
import { readAffiliateInvitation, withAffiliateInvitation } from "../../services/affiliateInvitation";
import "./styles/Login.css";

export default function Login() {
  const t = useTranslation();
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { search } = useLocation();
  const invitation = readAffiliateInvitation(search);
  const tool = new URLSearchParams(search).get("destino");
  const toolRequested = ["arkanum", "enigcode", "couch"].includes(tool);
  const destination = invitation !== null ? withAffiliateInvitation("/afiliados", invitation)
    : toolRequested ? "/" + tool : "/home";
  const [, , loginUser, loggedUser, , , isLoading, error, , , , , , user] = useAuth();
  const { register, handleSubmit } = useForm();
  const [newSession, setNewSession] = useState(false);
  const [checking, setChecking] = useState(Boolean(token));
  const [hidePassword, setHidePassword] = useState(true);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [loginChallenge, setLoginChallenge] = useState(null);
  const [lastCreds, setLastCreds] = useState(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    loggedUser(error => {
      if (active && [401, 403].includes(error.response?.status) && localStorage.getItem("token") === token) {
        localStorage.removeItem("token");
        window.__RN_LOGOUT__?.();
      }
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!user || !token) return;
    if (newSession) {
      if (lastCreds && window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: "SAVE_CREDS", ...lastCreds }));
      }
      dispatch(showAlert({ message: `Bienvenido a iDr.Mind, ${user.firstName}.`, alertType: 2 }));
    }
    navigate(newSession || toolRequested ? destination : "/home?seccion=perfil", { replace: true });
  }, [user, token, newSession, lastCreds, destination, toolRequested, navigate, dispatch]);

  function finishLogin(response) {
    if (!response) return;
    if (response.requiresTwoFactor) {
      setLoginChallenge(response.challengeId);
      return;
    }
    if (!response.token) return;
    localStorage.setItem("token", response.token);
    localStorage.setItem("idrmind.session.lastActivity", String(Date.now()));
    setChecking(true);
    setLoginChallenge(null);
    setNewSession(true);
  }

  async function submit(data) {
    if (isLoading || googleBusy) return;
    if (window.ReactNativeWebView) setLastCreds({ email: data.email, password: data.password });
    finishLogin(await loginUser(data));
  }

  if (checking || (token && user)) return <div role="status" aria-label={t("Comprobando sesión")}><IsLoading /></div>;

  return (
    <div className="login_page">
      <section className="login_shell idr-login-shell">
        <div className="login_card">
        <div className="idr-login-grid">
          <div className="idr-login-brand">
            <figure className="idr-login-identity">
              <div className="idr-login-mark">
                <img src={`${import.meta.env.BASE_URL}images/test_logo.png`} alt="" />
              </div>
              <figcaption>PROYECTO PENSAR</figcaption>
            </figure>
          </div>
          <section className="idr-login-form-card" aria-labelledby="idr-login-title">
            <h1 id="idr-login-title">{t("Inicia sesión")}</h1>
            {loginChallenge ? <EmailCodeForm key={loginChallenge}
              challengeId={loginChallenge} login onSuccess={finishLogin} onCancel={() => { setLoginChallenge(null); setLastCreds(null); }} /> : <>
            <p className="idr-login-intro">{t("Accede a tus cursos, diagnósticos y certificados.")}</p>
            {!window.ReactNativeWebView && <>
              <GoogleButton disabled={isLoading} onBusy={setGoogleBusy} onResult={finishLogin} />
              <div className="idr-login-divider"><span>{t("o usa tu correo")}</span></div>
            </>}
            <form className="idr-login-form" onSubmit={handleSubmit(submit)}>
              <div>
                <label htmlFor="idr-login-email">{t("Correo electrónico")}</label>
                <input id="idr-login-email" type="email" autoComplete="username" required {...register("email")} />
              </div>
              <div>
                <label htmlFor="idr-login-password">{t("Contraseña")}</label>
                <div className="idr-login-password">
                  <input id="idr-login-password" type={hidePassword ? "password" : "text"} autoComplete="current-password" required {...register("password")} />
                  <button type="button" aria-label={hidePassword ? t("Mostrar contraseña") : t("Ocultar contraseña")} onClick={() => setHidePassword(value => !value)}>
                    {hidePassword ? <LuEye aria-hidden="true" /> : <LuEyeOff aria-hidden="true" />}
                  </button>
                </div>
              </div>
              {error && <p className="idr-login-error" role="alert">{error.response?.data?.message || "No pudimos conectar con iDr.Mind. Inténtalo nuevamente."}</p>}
              <Link className="idr-login-recovery" to="/reset_password">{t("¿Olvidaste tu contraseña?")}</Link>
              <button className="idr-login-submit" type="submit" disabled={isLoading || googleBusy}>
                {isLoading ? t("Ingresando…") : t("Ingresar")} <LuArrowRight aria-hidden="true" />
              </button>
            </form>
            <p className="idr-login-register">{t("¿Aún no tienes cuenta?")} <Link to={withAffiliateInvitation("/register", invitation)}>{t("Regístrate")}</Link></p>
            </>}
          </section>
        </div>
        </div>
      </section>
    </div>
  );
}
