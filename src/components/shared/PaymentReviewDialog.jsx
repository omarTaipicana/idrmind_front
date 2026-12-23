import { useEffect, useRef } from "react";
import { LuExternalLink, LuX } from "react-icons/lu";

const money = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });

export default function PaymentReviewDialog({ payment, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const p = payment;
  const returned = Number(p.refund?.devuelto || 0);
  const name = [p.inscripcion?.user?.firstName, p.inscripcion?.user?.lastName].filter(Boolean).join(" ");
  const fields = [
    ["Discente", name], ["Curso o test", p.inscripcion?.course?.nombre || p.curso],
    ["Importe", money.format(Number(p.valorDepositado || 0))], ["Entidad", p.entidad],
    ["Referencia bancaria", p.idDeposito], ["ID del pago", p.id],
    ["Pago", p.confirmacion === false ? "Archivado" : p.verificado ? "Validado" : "Pendiente"],
    ["Facturación / SRI", p.contificoAutorizacion ? "Autorizada" : p.contificoDocumentoId ? "Pendiente de autorización" : "Sin factura"],
    ["Devolución", returned > 0 ? money.format(returned) : "Sin monto devuelto"],
    ["Observación", p.observacion],
  ];
  if (p.tipoPago !== "test_psicometrico") fields.push(
    ["Calificación", p.notaFinal], ["Aula virtual", p.tiempoActividadCurso],
    ["Clase Zoom", p.tiempoZoomCurso], ["Actividad total", p.tiempoTotalCurso],
  );
  return <dialog ref={ref} className="idr-payment-history" aria-labelledby="idr-payment-review-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header><h2 id="idr-payment-review-title">Detalle del pago</h2><button type="button" aria-label="Cerrar detalle" onClick={onClose}><LuX /></button></header>
    <div className="idr-payment-history__body">
      <dl className="idr-payment-facts">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
      {p.pagoUrl && <a className="vpActionBtn vpActionBtn--view" href={p.pagoUrl} target="_blank" rel="noopener noreferrer">
        <LuExternalLink aria-hidden="true" /> Abrir comprobante
      </a>}
    </div>
    <footer><button type="button" onClick={onClose}>Cerrar</button></footer>
  </dialog>;
}
