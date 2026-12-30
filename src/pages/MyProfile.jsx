import { useTranslation } from "../preferences/Preferences";
import { useEffect, useState } from "react";
import axios from "axios";
import { LuPencil, LuUser } from "react-icons/lu";
import AccountSecurity from "./auth/AccountSecurity";
import GoogleButton from "../components/shared/GoogleButton";
import getConfigToken from "../services/getConfigToken";
import "./styles/MyProfile.css";

const api = import.meta.env.VITE_API_URL;
const fields = [
  ["firstName", "Nombres", "text", "given-name"],
  ["lastName", "Apellidos", "text", "family-name"],
  ["cI", "Cédula", "text", "off", "numeric"],
  ["cellular", "Celular", "tel", "tel"],
  ["dateBirth", "Fecha de nacimiento", "date", "bday"],
];

const errorMessage = error => error.response?.data?.message || "No se pudo completar la operación. Inténtalo nuevamente.";

function validId(value) {
  if (!/^\d{10}$/.test(value)) return false;
  const sum = [...value.slice(0, 9)].reduce((total, digit, index) => {
    const product = Number(digit) * (index % 2 === 0 ? 2 : 1);
    return total + (product > 9 ? product - 9 : product);
  }, 0);
  return (10 - sum % 10) % 10 === Number(value[9]);
}

function ageInYears(dateBirth) {
  if (!dateBirth) return "";
  const [year, month, day] = dateBirth.split("-").map(Number);
  const now = new Date();
  const beforeBirthday = now.getMonth() + 1 < month ||
    (now.getMonth() + 1 === month && now.getDate() < day);
  const age = now.getFullYear() - year - Number(beforeBirthday);
  return Number.isFinite(age) && age >= 0 ? `${age} años` : "";
}

function PersonalForm({ user, onSave, onCancel }) {
  const t = useTranslation();
  const [province, setProvince] = useState(user.province || "");
  const [city, setCity] = useState(user.city || "");
  const [provinces, setProvinces] = useState([]);
  const [genders, setGenders] = useState([]);
  const [catalogError, setCatalogError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const config = { ...getConfigToken(), signal: controller.signal };
    Promise.allSettled([axios.get(api + "/senplades", config), axios.get(api + "/variables", config)]).then(([locations, variables]) => {
      if (controller.signal.aborted) return;
      if (locations.status === "fulfilled" && Array.isArray(locations.value.data)) setProvinces(locations.value.data);
      if (variables.status === "fulfilled" && Array.isArray(variables.value.data)) {
        setGenders(variables.value.data.map(item => item.genero).filter(Boolean));
      }
      setCatalogError(locations.status === "rejected" || variables.status === "rejected");
    });
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.cI = data.cI.replace(/\D/g, "");
    data.cellular = data.cellular.replace(/\D/g, "");
    if (!validId(data.cI)) return setError("Ingresa una cédula válida.");
    if (!/^09\d{8}$/.test(data.cellular)) return setError("Ingresa un celular de 10 dígitos que empiece por 09.");
    data.firstName = data.firstName.trim();
    data.lastName = data.lastName.trim();
    if (!data.firstName || !data.lastName) return setError("Completa tus nombres y apellidos.");
    setError("");
    setBusy(true);
    try {
      await axios.put(`${api}/users/${user.id}`, data, getConfigToken());
      onSave(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const options = values => [...new Set(values.filter(Boolean))].map(value => <option key={value} value={value}>{value}</option>);
  return (
    <form className="idr-profile-form idr-login-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>{t("Editar datos personales")}</legend>
        <div className="idr-profile-fields">
          {fields.map(([name, label, type, autoComplete, inputMode]) => (
            <label key={name}>{t(label)}
              <input name={name} defaultValue={user[name] || ""} type={type} autoComplete={autoComplete} inputMode={inputMode} required />
            </label>
          ))}
          <div><label htmlFor="idr-profile-genre">{t("Género")}</label><select id="idr-profile-genre" name="genre" defaultValue={user.genre || ""}>
            <option value="">{t("Selecciona una opción")}</option>
            {options([user.genre, ...genders])}
          </select></div>
          <div><label htmlFor="idr-profile-province">{t("Provincia")}</label><select id="idr-profile-province" name="province" value={province} onChange={e => { setProvince(e.target.value); setCity(""); }}>
            <option value="">{t("Selecciona una provincia")}</option>
            {options([user.province, ...provinces.map(item => item.provincia)])}
          </select></div>
          <div><label htmlFor="idr-profile-city">{t("Ciudad")}</label><select id="idr-profile-city" name="city" value={city} onChange={e => setCity(e.target.value)} required={Boolean(province)}>
            <option value="">{t("Selecciona una ciudad")}</option>
            {options([province === user.province ? user.city : "", ...provinces.filter(item => item.provincia === province).map(item => item.canton)])}
          </select></div>
        </div>
      </fieldset>
      {catalogError && <p role="status">Algunas opciones de ubicación o género no están disponibles en este momento.</p>}
      {error && <p role="alert" className="idr-login-error">{error}</p>}
      <div className="idr-profile-actions">
        <button className="idr-profile-primary" type="submit" disabled={busy}>{busy ? t("Guardando…") : t("Guardar cambios")}</button>
        <button className="idr-profile-secondary" type="button" onClick={onCancel} disabled={busy}>{t("Cancelar")}</button>
      </div>
    </form>
  );
}

export default function MyProfile({ user, onUpdated }) {
  const t = useTranslation();
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [google, setGoogle] = useState("loading");
  const [googleAttempt, setGoogleAttempt] = useState(0);

  useEffect(() => {
    if (window.ReactNativeWebView) return;
    const controller = new AbortController();
    setGoogle("loading");
    axios.get(api + "/users/google/status", { ...getConfigToken(), signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setGoogle(data?.linked === true ? "linked" : data?.linked === false ? "unlinked" : "error");
      })
      .catch(() => {
        if (!controller.signal.aborted) setGoogle("error");
      });
    return () => controller.abort();
  }, [user.id, googleAttempt]);
  const details = [
    ["Nombre", [user.firstName, user.lastName].filter(Boolean).join(" ")],
    ["Cédula", user.cI], ["Correo electrónico", user.email], ["Celular", user.cellular],
    ["Fecha de nacimiento", user.dateBirth ? user.dateBirth.split("-").reverse().join("/") : ""],
    ["Edad", ageInYears(user.dateBirth)], ["Género", user.genre], ["Provincia", user.province], ["Ciudad", user.city],
  ];

  return (
    <section className="idr-profile" aria-labelledby="idr-profile-title">
      <section className="homeCard idr-profile-card">
        <header className="idr-profile-header">
          <h1 id="idr-profile-title"><LuUser aria-hidden="true" /> {t("Mi perfil")}</h1>
          {!editing && <button type="button" className="idr-profile-secondary" onClick={() => { setNotice(""); setEditing(true); }}>
            <LuPencil aria-hidden="true" /> {t("Editar datos personales")}
          </button>}
        </header>
        {notice && <p className="idr-profile-notice" role="status">{t(notice)}</p>}
        {editing ? <PersonalForm user={user} onCancel={() => setEditing(false)} onSave={data => {
          onUpdated({ ...user, ...data });
          setEditing(false);
          setNotice("Datos personales actualizados.");
        }} /> : <dl className="idr-profile-details">
          {details.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value || t("Sin registrar")}</dd></div>)}
        </dl>}
      </section>

      <aside className="idr-profile-access" aria-label={t("Seguridad y acceso")}>
        <AccountSecurity enabled={user.twoFactorEnabled === true} />
        {!window.ReactNativeWebView && <section className="idr-google-profile" aria-labelledby="idr-profile-google">
          <h3 id="idr-profile-google">{t("Acceso con Google")}</h3>
          {google === "loading" && <p role="status">{t("Consultando vinculación con Google…")}</p>}
          {google === "error" && <>
            <p role="alert">{t("No se pudo consultar la vinculación con Google.")}</p>
            <button type="button" className="idr-profile-secondary" onClick={() => setGoogleAttempt(attempt => attempt + 1)}>
              {t("Reintentar")}
            </button>
          </>}
          {google === "linked" && <>
            <span className="idr-account-status" data-active="true" role="status">{t("Vinculado")}</span>
            <p>{t("Puedes iniciar sesión con Google.")}</p>
          </>}
          {(google === "unlinked" || google === "select") && <p>{t("Vincula una cuenta de Google con el mismo correo de iDr.Mind.")}</p>}
          {google === "select" && <GoogleButton purpose="link" onResult={result => {
            if (result?.linked === true) setGoogle("linked");
            else setGoogle("error");
          }} />}
          {google === "unlinked" && <button type="button" className="idr-profile-secondary" onClick={() => setGoogle("select")}>
            {t("Vincular Google")}
          </button>}
        </section>}
      </aside>
    </section>
  );
}
