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
  const { token } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    setReceipt(null);
    axios.post(`${api}/payment`, { token }, { signal:controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult(data);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.response?.status === 404
        ? "El enlace venció o fue reemplazado. Solicita otro desde Moodle."
        : "No se pudo consultar el pago. Intenta nuevamente.");
    });
    return () => controller.abort();
  }, [token]);

  async function upload(event) {
    event.preventDefault();
    if (!receipt || submitting) return;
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
    <h1>Pago de certificado</h1>
    {!result && !error && <p role="status">Consultando el enlace…</p>}
    {error && <p role="alert">{error}</p>}
    {messages[result?.status] && <p role="status">{messages[result.status]}</p>}
    {result?.status === "issued" && <a href={result.certificateUrl} target="_blank" rel="noopener noreferrer">Ver o descargar certificado</a>}
    {result?.status === "ready" && <form className="certificate-panel" onSubmit={upload}>
      <h2>{result.course}</h2>
      <p>Certificado {result.type} · <strong>USD {result.amount}</strong></p>
      {result.simulated ? <p>Prueba local. Adjunta un archivo ficticio. Este entorno no recibe transferencias.</p> : <>
        <p>Realiza el depósito o transferencia y adjunta el comprobante para validación.</p>
        <dl>
          <dt>Banco</dt><dd>Produbanco</dd>
          <dt>Cuenta corriente</dt><dd>27059112625</dd>
          <dt>Titular</dt><dd>IDR MIND EC S.A.S</dd>
          <dt>RUC</dt><dd>1793224943001</dd>
        </dl>
      </>}
      <label>Comprobante (PDF, PNG o JPEG, hasta 5 MB)
        <input type="file" accept="application/pdf,image/png,image/jpeg" required disabled={submitting}
          onChange={event => setReceipt(event.target.files[0])} />
      </label>
      <button disabled={submitting}>{submitting ? "Enviando…" : "Enviar comprobante"}</button>
    </form>}
  </main>;
}
