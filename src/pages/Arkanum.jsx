import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { LuBookOpen, LuRefreshCw, LuTrash2, LuUpload } from "react-icons/lu";
import getConfigToken from "../services/getConfigToken";
import { useTranslation } from "../preferences/Preferences";
import ArkanumReader from "./ArkanumReader";
import "./styles/Arkanum.css";
import CouchCover, { renderCover } from "./CouchCover";
import "./styles/Couch.css";

const base = import.meta.env.VITE_API_URL;
function formatSize(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)));
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}

async function fetchBook(api, book, action, controller, onProgress) {
  const response = await axios.get(`${api}/books/${book.id}/content/${action}`, {
    ...getConfigToken(),
    signal: controller.signal,
    responseType: "blob",
    onDownloadProgress: ({ loaded }) => onProgress(Math.min(100, Math.floor(loaded / book.bytes * 100))),
  });
  if (response.data.size !== book.bytes) throw new Error("Incomplete PDF");
  return { blob: response.data, receipt: response.headers["x-arkanum-receipt"] };
}

export default function Arkanum({ library = "arkanum" }) {
  const couch = library === "couch";
  const api = base + "/" + library;
  const fetchDocument = useCallback((...args) => fetchBook(api, ...args), [api]);
  const t = useTranslation();
  const [catalog, setCatalog] = useState(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [queue, setQueue] = useState([]);
  const [removing, setRemoving] = useState(null);
  const [removeError, setRemoveError] = useState(false);
  const activeUpload = useRef(null);
  const catalogRequest = useRef(null);

  const refresh = useCallback(async () => {
    catalogRequest.current?.abort();
    const request = new AbortController();
    catalogRequest.current = request;
    setFailed(false);
    try {
      const { data } = await axios.get(api + "/books", { ...getConfigToken(), signal: request.signal });
      if (!request.signal.aborted) setCatalog(data);
    } catch {
      if (!request.signal.aborted) setFailed(true);
    }
  }, [api]);

  useEffect(() => {
    refresh();
    return () => {
      catalogRequest.current?.abort();
      activeUpload.current?.abort();
    };
  }, [refresh]);

  function addFiles(files) {
    const entries = Array.from(files, file => {
      const error = !/\.pdf$/i.test(file.name) ? "Selecciona un PDF válido."
        : null;
      return { id: crypto.randomUUID(), file, stage: error ? "error" : "selected", error, retry: !error, percent: 0 };
    });
    setQueue(current => [...current, ...entries]);
  }

  useEffect(() => {
    if (activeUpload.current) return;
    const entry = queue.find(item => item.stage === "waiting");
    if (!entry) return;
    const request = new AbortController();
    activeUpload.current = request;
    const update = changes => {
      if (!request.signal.aborted) {
        setQueue(current => current.map(item => item.id === entry.id ? { ...item, ...changes } : item));
      }
    };
    const body = new FormData();
    body.append("book", entry.file, encodeURIComponent(entry.file.name));
    async function upload() {
      if (couch) {
        update({ stage: "cover" });
        const cover = await renderCover(entry.file, request.signal).catch(() => null);
        if (request.signal.aborted) return;
        if (cover) body.append("cover", cover);
      }
      update({ stage: "uploading" });
      return axios.put(api + "/books/" + entry.id, body, {
        ...getConfigToken(),
        signal: request.signal,
        onUploadProgress: ({ loaded, total }) => {
          if (total) update({ percent: Math.floor(loaded / total * 100), stage: loaded >= total ? "processing" : "uploading" });
        },
      });
    }
    upload().then(() => {
      update({ stage: "done", percent: 100 });
      if (!request.signal.aborted) refresh();
    }).catch(error => {
      const code = error.response?.data?.code;
      update({
        stage: "error",
        retry: code !== "invalid-pdf",
        error: code === "invalid-pdf" ? "Selecciona un PDF válido."
          : "No se pudo subir el PDF.",
      });
    }).finally(() => {
      if (activeUpload.current === request) activeUpload.current = null;
    });
  }, [queue, refresh, api, couch]);

  const record = useCallback(async receipt => {
    if (!receipt) return;
    try {
      await axios.post(api + "/activity", { receipt }, getConfigToken());
      refresh();
    } catch {
      // Reading and downloading remain available if statistics cannot be saved.
    }
  }, [refresh, api]);

  async function removeBook(book) {
    if (!window.confirm(t("¿Eliminar este libro y sus estadísticas?") + "\n" + book.title)) return;
    setRemoving(book.id);
    setRemoveError(false);
    try {
      await axios.delete(api + "/books/" + book.id, getConfigToken());
      refresh();
    } catch {
      setRemoveError(true);
    } finally {
      setRemoving(null);
    }
  }

  const books = catalog?.books.filter(book => book.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return (
    <div className={`arkanum arkanum-page ${couch ? "couch-page" : ""}`}>
      <header className="arkanum-header">
        <h1><LuBookOpen aria-hidden="true" />{t(couch ? "Herramientas Couch" : "ARKANUM – Libros")}</h1>
        {catalog && <button type="button" onClick={refresh}><LuRefreshCw aria-hidden="true" />{t("Actualizar")}</button>}
      </header>

      {catalog?.canManage && <section className="arkanum-panel" aria-labelledby="arkanum-management">
        <h2 id="arkanum-management">{t("Administrar libros")}</h2>
        <label className="arkanum-drop" onDragOver={event => event.preventDefault()} onDrop={event => {
          event.preventDefault();
          addFiles(event.dataTransfer.files);
        }}>
          <LuUpload aria-hidden="true" />
          <span>{t("Arrastra varios PDF aquí o selecciona archivos")}</span>
          <input type="file" multiple accept=".pdf,application/pdf" onChange={event => {
            addFiles(event.target.files);
            event.target.value = "";
          }} />
        </label>
        {queue.some(item => item.stage === "selected") && <div className="arkanum-confirm">
          <button type="button" onClick={() => setQueue(items => items.map(item =>
            item.stage === "selected" ? { ...item, stage: "waiting" } : item
          ))}>{t("Confirmar y guardar")}</button>
          <button type="button" onClick={() => setQueue(items => items.filter(item => item.stage !== "selected"))}>
            {t("Cancelar")}
          </button>
        </div>}
        {!!queue.length && <ul className="arkanum-queue">{queue.map(item => <li key={item.id}>
          <strong>{item.file.name}</strong> <small>{formatSize(item.file.size)}</small>
          {item.stage === "uploading" && <div className="arkanum-progress">
            <progress aria-label={item.file.name} value={item.percent} max="100" />{item.percent}%
          </div>}
          {item.stage !== "uploading" && <span role="status">{t(item.error || {
            cover: "Preparando portada…", selected: "Pendiente de confirmación", waiting: "En espera", processing: "Procesando PDF…", done: "Libro guardado",
          }[item.stage])}</span>}
          {item.stage === "error" && item.retry && <button type="button" onClick={() => setQueue(current =>
            current.map(entry => entry.id === item.id ? { ...entry, stage: "waiting", error: null, percent: 0 } : entry)
          )}>{t("Reintentar")}</button>}
        </li>)}</ul>}
        {removeError && <p role="alert">{t("No se pudo eliminar el libro.")}</p>}
      </section>}

      <section className="arkanum-panel" aria-labelledby="arkanum-catalog">
        <div className="arkanum-header">
          <h2 id="arkanum-catalog">{t("Catálogo de libros")}</h2>
          <input type="search" aria-label={t("Buscar libros")} placeholder={t("Buscar libros")}
            value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        {failed && <p role="alert">{t("No se pudo cargar el catálogo.")} <button type="button" onClick={refresh}>{t("Reintentar")}</button></p>}
        {!catalog && !failed && <p role="status">{t("Cargando…")}</p>}
        {books?.length === 0 && <p>{t("No se encontraron libros.")}</p>}
        {!!books?.length && <ul className={couch ? "couch-gallery" : "arkanum-books"}>{books.map(book => <li key={book.id}>
          <button type="button" className="arkanum-title" onClick={() => setSelected(book)}>
            {couch ? <CouchCover endpoint={api + "/books/" + book.id + "/cover"} hasCover={book.has_cover} />
              : <LuBookOpen aria-hidden="true" />}
            <span>{book.title}</span>
          </button>
          {catalog.canManage && <div className="arkanum-stats">
            <span>{t("Tamaño")} <strong>{formatSize(book.bytes)}</strong></span>
            <span>{t("Lectores únicos")} <strong>{book.readers}</strong></span>
            <span>{t("Usuarios que descargaron")} <strong>{book.downloads}</strong></span>
            <button type="button" title={t("Eliminar libro")} aria-label={t("Eliminar libro")} disabled={!!removing}
              onClick={() => removeBook(book)}><LuTrash2 aria-hidden="true" /></button>
          </div>}
        </li>)}</ul>}
      </section>

      {selected && <ArkanumReader book={selected} fetchBook={fetchDocument} onActivity={record} onClose={() => setSelected(null)}/>}
    </div>
  );
}
