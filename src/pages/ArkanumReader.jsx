import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LuBookOpen, LuChevronLeft, LuChevronRight, LuDownload, LuFile, LuMinus, LuPlus, LuX } from "react-icons/lu";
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
  const preview = useRef(null);
  const zoomPress = useRef(null);
  const wheel = useRef({ delta: 0, last: 0 });
  const [page, setPage] = useState(1);
  const [single, setSingle] = useState(() => matchMedia("(max-width: 700px)").matches);
  const [zoom, setZoom] = useState(100);
  const [renderedPage, setRenderedPage] = useState(0);
  const [viewError, setViewError] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const [percent, setPercent] = useState(null);

  const startPage = single ? page : page - (page + 1) % 2;
  const endPage = Math.min(pdf?.numPages ?? 1, startPage + Number(!single));
  const spread = endPage > startPage;

  const ready = renderedPage === `${startPage}-${endPage}` && !viewError;

  function turn(step) {
    if (!ready || flipLayer.current?.childElementCount) return;
    const target = step < 0 ? Math.max(1, startPage - (single ? 1 : 2)) : endPage + 1;
    if (target < 1 || target > (pdf?.numPages ?? 0)) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const source = step > 0 ? secondCanvas.current ?? canvas.current : canvas.current;
      flip.current = { step, snapshot: single ? null : copyPage(source) };
    }
    setPage(target);
  }

  function beginZoomPress(event) {
    if (zoom <= 100 || !event.isPrimary || event.button !== 0) return;
    const { scrollLeft, scrollTop } = preview.current;
    zoomPress.current = { x: event.clientX, y: event.clientY, scrollLeft, scrollTop, dragged: false };
  }

  function moveZoomPress(event) {
    const press = zoomPress.current;
    if (zoom <= 100 || !press || !event.isPrimary || !(event.buttons & 1)) return;
    const x = event.clientX - press.x;
    const y = event.clientY - press.y;
    if (Math.hypot(x, y) > 8) press.dragged = true;
    if (press.dragged && event.pointerType === "mouse") {
      preview.current.scrollTo(press.scrollLeft - x, press.scrollTop - y);
    }
  }

  function advanceZoomedPage(event) {
    const press = zoomPress.current;
    zoomPress.current = null;
    if (zoom <= 100 || !press || press.dragged || event.ctrlKey || event.metaKey ||
      Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) return;
    turn(1);
  }

  const viewLabel = t(single ? "Cambiar a vista libro" : "Cambiar a página única");

  useEffect(() => {
    preview.current.scrollTo(0, 0);
  }, [startPage, single, zoom]);

  useEffect(() => {
    const viewport = preview.current;
    function onWheel(event) {
      if (zoom > 100 || event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (!ready || flipLayer.current?.childElementCount) return;
      const now = performance.now();
      if (now - wheel.current.last > 180 || Math.sign(event.deltaY) !== Math.sign(wheel.current.delta)) wheel.current.delta = 0;
      wheel.current.last = now;
      wheel.current.delta += event.deltaY * (event.deltaMode ? 24 : 1);
      if (Math.abs(wheel.current.delta) >= 45) {
        const step = Math.sign(wheel.current.delta);
        wheel.current.delta = 0;
        turn(step);
      }
    }
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  });

  useLayoutEffect(() => {
    if (!ready || !flip.current || !flipLayer.current) return;
    const { step, snapshot } = flip.current;
    flip.current = null;
    if (single) {
      const sheet = canvas.current;
      const animation = sheet.animate([
        { opacity: .45, transform: `translateX(${step * 6}%)` },
        { opacity: 1, transform: "translateX(0)" },
      ], { duration: 260, easing: "ease-out" });
      return () => animation.cancel();
    }
    const leaf = document.createElement("div");
    leaf.className = step > 0 ? "arkanum-turn-next" : "arkanum-turn-prev";
    const reverse = copyPage(step > 0 ? canvas.current : secondCanvas.current ?? canvas.current);
    leaf.append(snapshot, reverse);
    flipLayer.current.append(leaf);
    const cleanup = () => leaf.remove();
    leaf.addEventListener("animationend", cleanup, { once: true });
    const timer = setTimeout(cleanup, 700);
    return () => { clearTimeout(timer); cleanup(); };
  }, [ready, renderedPage, single]);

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
      const viewport = pdfPage.getViewport({ scale: Math.min(4, 2500 / Math.max(base.width, base.height)) });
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
    <div ref={preview} className={`arkanum-preview ${zoom > 100 ? "arkanum-zoomed" : ""}`}>
      <div className="arkanum-reading-area">
      {viewError && <p role="alert">{t("No se pudo abrir el PDF.")}</p>}
      {!viewError && !ready && <p role="status">{t("Cargando PDF…")}</p>}
      <div key={`${startPage}-${endPage}`} hidden={!ready}
        style={{ "--reader-zoom": zoom / 100 }}
        className={`arkanum-book ${spread ? "arkanum-spread" : ""}`}
        onPointerDown={beginZoomPress}
        onPointerMove={moveZoomPress}
        onPointerCancel={() => { zoomPress.current = null; }}
        onClick={advanceZoomedPage}
        onTouchStart={event => { touch.current = event.touches[0].clientX; }}
        onTouchEnd={event => {
          if (zoom > 100 || touch.current === null) return;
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
        <button type="button" className="arkanum-leaf arkanum-leaf-prev" tabIndex={-1} disabled={zoom > 100 || startPage <= 1}
          aria-label={t("Página anterior")} onClick={() => { if (Date.now() - swipeTime.current > 350) turn(-1); }} />
        <button type="button" className="arkanum-leaf arkanum-leaf-next" tabIndex={-1} disabled={zoom > 100 || endPage >= (pdf?.numPages ?? 0)}
          aria-label={t("Página siguiente")} onClick={() => { if (Date.now() - swipeTime.current > 350) turn(1); }} />
      </div>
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
      {pdf && <button type="button" className="arkanum-view-switch" title={viewLabel} aria-label={viewLabel}
        onClick={() => { flip.current = null; setSingle(mode => !mode); }}>
        {single ? <LuBookOpen aria-hidden="true" /> : <LuFile aria-hidden="true" />}
      </button>}
      {pdf && <div className="arkanum-zoom-controls">
        <button type="button" disabled={zoom <= 100} aria-label={t("Alejar")} title={t("Alejar")}
          onClick={() => setZoom(value => Math.max(100, value - 25))}><LuMinus aria-hidden="true" /></button>
        <button type="button" aria-label={t("Restablecer zoom")} title={t("Restablecer zoom")}
          onClick={() => setZoom(100)}>{zoom}%</button>
        <button type="button" disabled={zoom >= 250} aria-label={t("Acercar")} title={t("Acercar")}
          onClick={() => setZoom(value => Math.min(250, value + 25))}><LuPlus aria-hidden="true" /></button>
      </div>}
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
