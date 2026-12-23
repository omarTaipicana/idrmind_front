import { useTranslation } from "../../preferences/Preferences";
import { LuKeyRound, LuShieldCheck } from "react-icons/lu";
import { useState } from "react";
import axios from "axios";
import getConfigToken from "../../services/getConfigToken";

const base = `${import.meta.env.VITE_API_URL}/users/security`;
const message = error => error.response?.data?.message || "No se pudo completar la operación. Inténtalo nuevamente.";

export function EmailCodeForm({ challengeId, login = false, onSuccess, onCancel }) {
  const t = useTranslation();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post(
        `${base}/${login ? "login/confirm" : "confirm"}`,
        { challengeId, code },
        login ? {} : getConfigToken(),
      );
      onSuccess(data);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="idr-login-form idr-code-form" onSubmit={submit}>
      <p>{t("Enviamos un código de 6 dígitos a tu correo. Caduca en 10 minutos.")}</p>
      <div>
        <label htmlFor="idr-security-code">{t("Código de seguridad")}</label>
        <input id="idr-security-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
          required maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} />
      </div>
      {error && <p role="alert" className="idr-login-error">{error}</p>}
      <button className="idr-login-submit" type="submit" disabled={busy}>{busy ? t("Verificando…") : t("Confirmar código")}</button>
      <button type="button" className="idr-login-text-button" disabled={busy} onClick={onCancel}>{login ? t("Volver al inicio de sesión") : t("Cancelar")}</button>
    </form>
  );
}

export default function AccountSecurity({ enabled }) {
  const t = useTranslation();
  const [override, setOverride] = useState(null);
  const twoFactorEnabled = override ?? enabled;
  const [editingPassword, setEditingPassword] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function request(purpose, values = {}) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await axios.post(`${base}/challenge`, { purpose, ...values }, getConfigToken());
      setChallenge({ id: data.challengeId, purpose });
      setEditingPassword(false);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  function changePassword(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("newPassword") !== form.get("confirmPassword")) {
      setError("Las contraseñas nuevas deben coincidir.");
      return;
    }
    request("password", {
      currentPassword: form.get("currentPassword"),
      newPassword: form.get("newPassword"),
    });
  }

  function completed(data) {
    if (data.passwordChanged) setNotice("Contraseña actualizada. Se cerraron las otras sesiones.");
    else {
      setOverride(data.twoFactorEnabled);
      setNotice(data.twoFactorEnabled ? "Doble factor activado." : "Doble factor desactivado.");
    }
    setChallenge(null);
  }

  return (
    <section className="idr-google-profile idr-account-security" aria-labelledby="idr-account-security-heading">
      <h3 id="idr-account-security-heading">{t("Seguridad de la cuenta")}</h3>
      <div className="idr-account-factor">
        <span>{t("Doble factor por correo")}</span>
        <strong className="idr-account-status" data-active={twoFactorEnabled}>{twoFactorEnabled ? t("Activado") : t("Desactivado")}</strong>
      </div>
      {error && <p role="alert" className="idr-login-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {challenge ? <EmailCodeForm key={challenge.id} challengeId={challenge.id} onSuccess={completed} onCancel={() => setChallenge(null)} /> :
        editingPassword ? <form className="idr-login-form" onSubmit={changePassword}>
          <label>{t("Contraseña actual")}<input type="password" name="currentPassword" autoComplete="current-password" required /></label>
          <label>{t("Nueva contraseña")}<input type="password" name="newPassword" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
          <label>{t("Repite la nueva contraseña")}<input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
          <button type="submit" className="idr-login-submit" disabled={busy}>{busy ? "Enviando…" : t("Enviar código de confirmación")}</button>
          <button type="button" className="idr-login-text-button" disabled={busy} onClick={() => { setEditingPassword(false); setError(""); }}>{t("Cancelar")}</button>
        </form> :
        <div className="idr-account-actions">
          <button type="button" className="idr-profile-primary" disabled={busy} onClick={() => request(twoFactorEnabled ? "disable" : "enable")}>
            <LuShieldCheck aria-hidden="true" />
            {busy ? "Enviando código…" : twoFactorEnabled ? t("Desactivar doble factor") : t("Activar doble factor")}
          </button>
          <button type="button" className="idr-profile-secondary" disabled={busy} onClick={() => { setEditingPassword(true); setError(""); setNotice(""); }}><LuKeyRound aria-hidden="true" /> {t("Cambiar contraseña")}</button>
        </div>}
    </section>
  );
}
