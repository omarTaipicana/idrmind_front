import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { LuBookOpen } from "react-icons/lu";
import { getDocument, PDFWorker } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import getConfigToken from "../services/getConfigToken";

export async function renderCover(file, signal) {
  const url = URL.createObjectURL(file);
  const port = new Worker(workerUrl, { type: "module" });
  const worker = new PDFWorker({ port });
  const task = getDocument({ url, worker, isEvalSupported: false });
  const abort = () => task.destroy().catch(() => {});
  signal.addEventListener("abort", abort, { once: true });
  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(400 / base.width, 560 / base.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    await page.render({ viewport, canvasContext: canvas.getContext("2d", { alpha: false }) }).promise;
    return canvas.toDataURL("image/jpeg", .8);
  } finally {
    signal.removeEventListener("abort", abort);
    await task.destroy().catch(() => {});
    worker.destroy();
    port.terminate();
    URL.revokeObjectURL(url);
  }
}

export default function CouchCover({ endpoint, hasCover }) {
  const target = useRef(null);
  const [cover, setCover] = useState(null);
  useEffect(() => {
    if (!hasCover) return;
    const request = new AbortController();
    let url;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      axios.get(endpoint, { ...getConfigToken(), responseType: "blob", signal: request.signal }).then(({ data }) => {
        if (request.signal.aborted) return;
        url = URL.createObjectURL(data);
        setCover(url);
      }).catch(() => {});
    }, { rootMargin: "180px" });
    observer.observe(target.current);
    return () => {
      observer.disconnect();
      request.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [endpoint, hasCover]);
  return <span ref={target} className="couch-cover" aria-hidden="true">
    {cover ? <img src={cover} alt="" /> : <LuBookOpen />}
  </span>;
}
