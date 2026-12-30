import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight, LuDownload, LuX } from "react-icons/lu";
import { getDocument, PDFWorker } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useTranslation } from "../preferences/Preferences";

export default function ArkanumReader({ book, fetchBook, onActivity, onClose }) {
  const t = useTranslation();
  const dialog = useRef(null);
  const canvas = useRef(null);
  const secondCanvas = useRef(null);
  const flip = useRef(null);
  const flipLayer = useRef(null);
  const touch = useRef(null);
  const swipeTime = useRef(0);
  const download = useRef(null);
  const viewReceipt = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [page, setPage] = useState(1);
  const [renderedPage, setRenderedPage] = useState(0);
  const [viewError, setViewError] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const [percent, setPercent] = useState(null);

  const startPage = page;
  const endPage = Math.min(pdf?.numPages ?? 1, startPage + 1);
  const spread = endPage > startPage;

  const ready = renderedPage === `${startPage}-${endPage}` && !viewError;

  function turn(step) {
    if (!ready || flipLayer.current?.childElementCount) return;
    const target = step < 0 ? Math.max(1, startPage - 2) : endPage + 1;
    if (target < 1 || target > (pdf?.numPages ?? 0)) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const source = step > 0 ? secondCanvas.current ?? canvas.current : canvas.current;
      const snapshot = copyPage(source);
      flip.current = { step, snapshot };
    }
    setPage(target);
  }

  useLayoutEffect(() => {
    if (!ready || !flip.current || !flipLayer.current) return;
    const { step, snapshot } = flip.current;
    flip.current = null;
    const leaf = document.createElement("div");
    leaf.className = step > 0 ? "arkanum-turn-next" : "arkanum-turn-prev";
    const reverse = copyPage(step > 0 ? canvas.current : secondCanvas.current ?? canvas.current);
    leaf.append(snapshot, reverse);
    flipLayer.current.append(leaf);
    const cleanup = () => leaf.remove();
    leaf.addEventListener("animationend", cleanup, { once: true });
    const timer = setTimeout(cleanup, 700);
    return () => { clearTimeout(timer); cleanup(); };
  }, [ready, renderedPage]);

  useEffect(() => {
    dialog.current.showModal();
    return () => download.current?.abort();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    let port, worker, loading;
    async function openPdf() {
      try {
        const { blob, receipt } = await fetchBook(book, "view", request, () => {});
        const data = await blob.arrayBuffer();
        if (request.signal.aborted) return;
        port = new Worker(workerUrl, { type: "module" });
        worker = new PDFWorker({ port });
        loading = getDocument({ data, worker, isEvalSupported: false });
        const document = await loading.promise;
        if (request.signal.aborted) return;
        viewReceipt.current = receipt;
        setPdf(document);
      } catch {
        if (!request.signal.aborted) setViewError(true);
      }
    }
    openPdf();
    return () => {
      request.abort();
      Promise.resolve(loading?.destroy()).catch(() => {}).finally(() => {
        worker?.destroy();
        port?.terminate();
      });
    };
  }, [book, fetchBook]);

  useEffect(() => {
    if (!pdf) return;
    let active = true;
    const tasks = [];
    async function draw(number, element) {
      const pdfPage = await pdf.getPage(number);
      if (!active) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: Math.min(2, 1450 / Math.max(base.width, base.height)) });
      element.width = Math.ceil(viewport.width);
      element.height = Math.ceil(viewport.height);
      const task = pdfPage.render({ canvasContext: element.getContext("2d"), viewport });
      tasks.push(task);
      await task.promise;
    }
    async function renderPage() {
      try {
        await draw(startPage, canvas.current);
        if (active && spread) await draw(endPage, secondCanvas.current);
        if (!active) return;
        const first = canvas.current;
        const last = spread ? secondCanvas.current : first;
        first.parentElement.style.setProperty("--page-ratio", Math.min(first.width / first.height, last.width / last.height));
        setRenderedPage(`${startPage}-${endPage}`);
        if (viewReceipt.current) {
          const receipt = viewReceipt.current;
          viewReceipt.current = null;
          onActivity(receipt);
        }
      } catch {
        if (active) setViewError(true);
      }
    }
    setViewError(false);
    renderPage();
    return () => {
      active = false;
      tasks.forEach(task => task.cancel());
    };
  }, [pdf, startPage, endPage, spread, onActivity]);

  async function downloadBook() {
    if (download.current) return;
    const request = new AbortController();
    download.current = request;
    setDownloadError(false);
    setPercent(0);
    try {
      const { blob, receipt } = await fetchBook(book, "download", request, setPercent);
      if (request.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = book.title + ".pdf";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      onActivity(receipt);
    } catch {
      if (!request.signal.aborted) setDownloadError(true);
    } finally {
      download.current = null;
      if (dialog.current) setPercent(null);
    }
  }

  return <dialog ref={dialog} className="arkanum arkanum-dialog" aria-labelledby="arkanum-reader-title"
    onKeyDown={event => {
      if (event.key === "ArrowLeft") turn(-1);
      if (event.key === "ArrowRight") turn(1);
    }}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="arkanum-reader-header">
      <h2 id="arkanum-reader-title" title={book.title}>{book.title}</h2>
      <button type="button" aria-label={t("Cerrar")} title={t("Cerrar")} onClick={onClose}><LuX aria-hidden="true" /></button>
    </header>
    <div className="arkanum-preview">
      {viewError && <p role="alert">{t("No se pudo abrir el PDF.")}</p>}
      {!viewError && !ready && <p role="status">{t("Cargando PDF…")}</p>}
      <div key={`${startPage}-${endPage}`} hidden={!ready}
        className={`arkanum-book ${spread ? "arkanum-spread" : ""}`}
        onTouchStart={event => { touch.current = event.touches[0].clientX; }}
        onTouchEnd={event => {
          if (touch.current === null) return;
          const distance = event.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(distance) > 55) {
            swipeTime.current = Date.now();
            turn(distance < 0 ? 1 : -1);
          }
        }}>
        <canvas className="arkanum-sheet" ref={canvas} aria-label={t("Vista previa del PDF")} />
        {spread && <canvas className="arkanum-sheet" ref={secondCanvas} aria-label={t("Vista previa del PDF")} />}
        <div className="arkanum-flip-layer" ref={flipLayer} aria-hidden="true" />
        <button type="button" className="arkanum-leaf arkanum-leaf-prev" tabIndex={-1} disabled={startPage <= 1}
          aria-label={t("Página anterior")} onClick={() => { if (Date.now() - swipeTime.current > 350) turn(-1); }} />
        <button type="button" className="arkanum-leaf arkanum-leaf-next" tabIndex={-1} disabled={endPage >= (pdf?.numPages ?? 0)}
          aria-label={t("Página siguiente")} onClick={() => { if (Date.now() - swipeTime.current > 350) turn(1); }} />
      </div>
    </div>
    <footer className="arkanum-toolbar">
      <button type="button" onClick={downloadBook} disabled={percent !== null}
        aria-label={t("Descargar PDF")} title={t("Descargar PDF")}>
        <LuDownload aria-hidden="true" />
      </button>
      {percent !== null && <>
        <div className="arkanum-progress"><progress aria-label={t("Descargar PDF")} value={percent} max="100" />{percent}%</div>
        <button type="button" onClick={() => download.current?.abort()}>{t("Cancelar descarga")}</button>
      </>}
      {pdf && <nav aria-label={t("Páginas del PDF")}>
        <button type="button" disabled={startPage <= 1} aria-label={t("Página anterior")}
          onClick={() => turn(-1)}><LuChevronLeft aria-hidden="true" /></button>
        <span aria-live="polite">{spread ? `${startPage}–${endPage}` : startPage} / {pdf.numPages}</span>
        <button type="button" disabled={endPage >= pdf.numPages} aria-label={t("Página siguiente")}
          onClick={() => turn(1)}><LuChevronRight aria-hidden="true" /></button>
      </nav>}
    </footer>
    {downloadError && <p role="alert">{t("No se pudo descargar el PDF.")}</p>}
  </dialog>;
}

function copyPage(source) {
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext("2d").drawImage(source, 0, 0);
  return copy;
}
