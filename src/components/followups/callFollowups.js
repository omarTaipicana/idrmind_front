import axios from "axios";
import getConfigToken from "../../services/getConfigToken";

const base = `${import.meta.env.VITE_API_URL}/call-followups`;
export const outcomes = {
  sin_respuesta: "Sin respuesta",
  numero_incorrecto: "Número incorrecto",
  interesado: "Interesado",
  no_interesado: "No interesado",
  volver_llamar: "Volver a llamar",
  pago_pendiente: "Pago pendiente",
};

export const currency = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
export const callDate = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Guayaquil",
});

export async function callRequest(path, { signal, params, data } = {}) {
  const config = { ...getConfigToken(), signal, params };
  const response = data
    ? await axios.post(base + path, data, config)
    : await axios.get(base + path, config);
  return response.data;
}
export const callError = error => error.response?.data?.message ||
  (error.response?.status === 403 ? "Tu cuenta no tiene permiso para esta acción." : "No se pudo completar la consulta. Intenta nuevamente.");
