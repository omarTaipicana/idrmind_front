export function psychometricPdfFilename(user, number, fallback) {
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const safePart = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const participant = safePart(name).slice(0, 100).replace(/-+$/g, "") || "participante";
  const assessment = safePart(number) || safePart(fallback) || "informe";
  return `Proyecto-Pensar-${participant}-Evaluacion-${assessment}.pdf`;
}

const downloadDateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Guayaquil",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit",
  hourCycle: "h23",
});

export function datedPdfFilename(filename, now = new Date()) {
  const parts = Object.fromEntries(downloadDateFormat.formatToParts(now).map(({ type, value }) => [type, value]));
  const stamp = `${parts.year}-${parts.month}-${parts.day}_${parts.hour}-${parts.minute}-${parts.second}`;
  return filename.replace(/\.pdf$/i, `_${stamp}.pdf`);
}

export function showPsychometricPdf(pdf, tab, filename, downloadLabel) {
  const url = URL.createObjectURL(pdf);
  let displayed = false;
  try {
    const open = tab && !tab.closed;
    const doc = open ? tab.document : document;
    const download = doc.createElement("a");
    download.href = url;
    download.download = filename;
    download.addEventListener("click", () => {
      download.download = datedPdfFilename(filename);
    });
    download.textContent = downloadLabel;

    if (!open) {
      doc.body.appendChild(download);
      download.click();
      download.remove();
      return;
    }

    doc.title = filename;
    doc.body.style.cssText = "margin:0;display:flex;flex-direction:column;height:100vh;background:#18243a;font:16px system-ui";
    const toolbar = doc.createElement("header");
    toolbar.style.cssText = "padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;color:white;flex-wrap:wrap";
    const title = doc.createElement("strong");
    title.textContent = filename;
    title.style.overflowWrap = "anywhere";
    download.style.cssText = "padding:8px 14px;background:white;color:#173653;border-radius:6px;font-weight:700;text-decoration:none";
    toolbar.append(title, download);
    const frame = doc.createElement("iframe");
    frame.title = filename;
    frame.src = url + "#toolbar=0";
    frame.style.cssText = "width:100%;flex:1;min-height:0;border:0";
    doc.body.replaceChildren(toolbar, frame);
    tab.addEventListener("pagehide", () => URL.revokeObjectURL(url), { once: true });
    displayed = true;
  } finally {
    if (!displayed) setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
