import { useTranslation } from "../preferences/Preferences";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import "./styles/CertificateRequest.css";

const api = `${import.meta.env.VITE_API_URL}/certificate-requests`;
const messages = {
  payment_review: "Recibimos tu comprobante. El pago está pendiente de revisión.",
  paid: "El pago está confirmado o cubierto por un beneficio. El certificado está en preparación.",
  manual_review: "Secretaría debe revisar el importe o el beneficio asociado antes de que puedas registrar el pago.",
  issued: "Tu certificado ya está disponible.",
};

export default function CertificatePayment() {
  const t = useTranslation();
  const { token } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [canRetry, setCanRetry] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    setCanRetry(false);
    setReceipt(null);
    if (!/^[a-f0-9]{64}$/.test(token ?? "")) {
      setError("El enlace de pago no es válido. Solicita otro desde Moodle.");
      return () => controller.abort();
    }
    axios.post(`${api}/payment`, { token }, { signal: controller.signal, timeout: 15000 }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (data?.status === "ready" || Object.hasOwn(messages, data?.status)) {
        setResult(data);
      } else {
        setError("El servicio devolvió una respuesta inesperada. Intenta nuevamente.");
        setCanRetry(true);
      }
    }).catch(error => {
      if (controller.signal.aborted) return;
      const expired = error.response?.status === 404;
      setCanRetry(!expired);
      setError(expired
        ? "El enlace venció o fue reemplazado. Solicita otro desde Moodle."
        : "No se pudo consultar el pago. Intenta nuevamente.");
    });
    return () => controller.abort();
  }, [token, attempt]);

  async function upload(event) {
    event.preventDefault();
    if (!receipt || submitting || result?.status !== "ready") return;
    if (!["application/pdf", "image/png", "image/jpeg"].includes(receipt.type)) {
      return setError("Adjunta un comprobante en PDF, PNG o JPEG.");
    }
    if (receipt.size > 5 * 1024 * 1024) return setError("El archivo debe pesar hasta 5 MB.");
    setError("");
    setSubmitting(true);
    const data = new FormData();
    data.append("receipt", receipt);
    try {
      const response = await axios.post(`${api}/receipt`, data, { headers:{ Authorization:`Bearer ${token}` } });
      setResult(response.data);
    } catch (error) {
      setError(error.response?.status === 404 ? "El enlace venció o fue reemplazado. Solicita otro desde Moodle."
        : error.response?.data?.message || "No se pudo registrar el comprobante. Intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="certificate-page certificate-payment">
    <header className="certificate-payment-header">
      <img src="/images/idrmind_logo_sf.png" alt="iDr.Mind" width="160" />
      <h1>{t("Pago de certificado")}</h1>
      <p>{t("Registra tu transferencia y envía el comprobante para revisión.")}</p>
    </header>
    {!result && !error && <p className="certificate-payment-notice" role="status">{t("Consultando el enlace…")}</p>}
    {error && <div className="certificate-payment-notice certificate-payment-error" role="alert">
      <p>{t(error)}</p>
      {canRetry && <button type="button" onClick={() => setAttempt(current => current + 1)}>{t("Volver a intentar")}</button>}
    </div>}
    {messages[result?.status] && <p className="certificate-payment-notice" role="status">{t(messages[result.status])}</p>}
    {result?.status === "issued" && <a href={result.certificateUrl} target="_blank" rel="noopener noreferrer">{t("Ver o descargar certificado")}</a>}
    {result?.status === "ready" && <form className="certificate-panel" onSubmit={upload}>
      <div className="certificate-payment-summary">
        <div><h2>{result.course}</h2><span>{t("Certificado")} {t(result.type)}</span></div>
        <div className="certificate-payment-amount"><span>{t("Importe")}</span><strong>USD {result.amount}</strong></div>
      </div>
      {result.simulated ? <p>{t("Prueba local. Adjunta un archivo ficticio. Este entorno no recibe transferencias.")}</p> : <>
        <h3>{t("Datos para la transferencia")}</h3>
        <p>{t("Transfiere el importe indicado y adjunta el comprobante para que Secretaría lo revise.")}</p>
        <dl className="certificate-bank-details">
          <dt>{t("Banco")}</dt><dd>Produbanco</dd>
          <dt>{t("Cuenta corriente")}</dt><dd>27059112625</dd>
          <dt>{t("Titular")}</dt><dd>IDR MIND EC S.A.S</dd>
          <dt>RUC</dt><dd>1793224943001</dd>
        </dl>
      </>}
      <label className="certificate-upload">{t("Comprobante de transferencia")}
        <small>{t("PDF, PNG o JPEG de hasta 5 MB")}</small>
        <input type="file" accept="application/pdf,image/png,image/jpeg" required disabled={submitting}
          onChange={event => setReceipt(event.target.files[0])} />
      </label>
      <button disabled={!receipt || submitting}>{submitting ? t("Enviando…") : t("Enviar comprobante")}</button>
    </form>}
  </main>;
}
