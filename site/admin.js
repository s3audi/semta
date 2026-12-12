const dialog = document.querySelector("#admin");
const form = document.querySelector("#admin-form");
const sectionInputs = [...form.querySelectorAll("[data-section]")];
const status = document.querySelector("#admin-status");
const editor = document.querySelector("#reference-editor");
const logoPreview = document.querySelector("#logo-preview");
const siteBrand = document.querySelector(".brand");
const originalBrand = siteBrand.querySelector(".custom-logo") ? null : siteBrand.innerHTML;
const standardBrand = '<span class="mark" aria-hidden="true"></span><span class="brand-name">SEMTA<small>ELEKTRİK İNŞAAT</small></span>';
const saveButton = document.querySelector("#admin-save");
const importFile = document.querySelector("#json-file");
const logoFile = document.querySelector("#logo-file");
const imagePrefix = "data:image/webp;base64,";
const mediaDialog = document.querySelector("#media-dialog");
const mediaGrid = document.querySelector("#media-grid");
const mediaStatus = document.querySelector("#media-status");
const mediaMore = document.querySelector("#media-more");
const mediaUpload = document.querySelector("#media-upload");
const mediaUploadOpen = document.querySelector("#media-upload-open");
let gallery;
const fields = [
  { key: "title", label: "Proje adı", limit: 100 },
  { key: "category", label: "Kategori", limit: 55 },
  { key: "year", label: "Dönem (isteğe bağlı)", limit: 24, optional: true },
  { key: "description", label: "Proje yazısı", control: "textarea", limit: 2000 },
  { key: "imageUrl", label: "Görsel URL’si", type: "image", limit: 2048 },
  { key: "hoverImageUrl", label: "İlk üç kart için ikinci görsel", type: "image", limit: 2048 },
  { key: "textUrl", label: "Metin URL’si", type: "url", limit: 2048 },
  { key: "url", label: "Proje sayfası bağlantısı", type: "url", limit: 2048 },
];
let current;
let draftLogo;
let saved = false;
let processingLogo = false;

function announce(message, error = false) {
  status.textContent = message;
  status.classList.toggle("error", error);
}

async function requestSettings(options) {
  const response = await fetch("/api/settings", options);
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Oturumunuzu kontrol edip sayfayı yenileyin.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function showLogo(target, logo) {
  if (!logo) {
    target.innerHTML = originalBrand || standardBrand;
    return;
  }
  const image = new Image();
  image.className = "custom-logo";
  image.alt = "";
  image.width = 240;
  image.height = 72;
  image.src = logo;
  target.replaceChildren(image);
}

function addReference(project = {}) {
  const item = document.createElement("details");
  item.className = "reference-fields";
  const legend = document.createElement("summary");
  legend.textContent = project.title || "Yeni referans";
  item.append(legend);
  for (const field of fields) {
    const label = document.createElement("label");
    label.textContent = field.label;
    const input = document.createElement(field.control ?? "input");
    input.name = field.key;
    input.maxLength = field.limit;
    input.required = !field.optional && field.type !== "url" && field.type !== "image";
    if (field.type === "url") input.type = "url";
    if (field.type === "image") input.inputMode = "url";
    if (field.control === "textarea") input.rows = 3;
    input.value = project[field.key] ?? "";
    label.append(input);
    item.append(label);
    if (field.type === "image") {
      const chooseImage = document.createElement("button");
      chooseImage.type = "button";
      chooseImage.className = "admin-secondary media-picker";
      chooseImage.textContent = field.key === "hoverImageUrl" ? "R2’den ikinci görseli seç" : "R2’den proje görseli seç";
      chooseImage.addEventListener("click", () => openMedia((image) => { input.value = image.url; }));
      item.append(chooseImage);
    }
    if (field.key === "textUrl") {
      const fetchText = document.createElement("button");
      fetchText.type = "button";
      fetchText.className = "admin-secondary pull-text";
      fetchText.textContent = "URL’den metni al";
      fetchText.addEventListener("click", () => pullProjectText(item, fetchText));
      item.append(fetchText);
    }
  }
  const projectTitle = item.querySelector('[name="title"]');
  projectTitle.addEventListener("input", () => {
    legend.textContent = projectTitle.value.trim() || "Yeni referans";
  });
  const promote = document.createElement("button");
  promote.type = "button";
  promote.className = "admin-secondary";
  promote.textContent = "İlk sıraya taşı";
  promote.addEventListener("click", () => {
    editor.prepend(item);
    legend.focus();
    announce("Referans ilk sıraya taşındı. Yayımlamak için değişiklikleri kaydedin.");
  });
  item.append(promote);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "admin-secondary";
  remove.textContent = "Referansı kaldır";
  remove.setAttribute("aria-label", project.title ? `${project.title} referansını kaldır` : "Yeni referansı kaldır");
  remove.addEventListener("click", () => item.remove());
  item.append(remove);
  editor.append(item);
  return item;
}

async function readProjectText(url) {
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Metin URL’si açılamadı.");
  if (!/^text\/plain(?:;|$)/i.test(response.headers.get("Content-Type") ?? "")) {
    throw new Error("Metin URL’si bir düz metin dosyası (text/plain) döndürmelidir.");
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Metin dosyası boş.");
  const decoder = new TextDecoder();
  let value = "";
  let size = 0;
  while (true) {
    const { value: chunk, done } = await reader.read();
    if (done) break;
    size += chunk.byteLength;
    if (size > 8192) {
      await reader.cancel();
      throw new Error("Proje yazısı en fazla 2.000 karakter olabilir.");
    }
    value += decoder.decode(chunk, { stream: true });
  }
  value = (value + decoder.decode()).trim();
  if (!value || value.length > 2000) {
    throw new Error("Proje yazısı boş olamaz ve en fazla 2.000 karakter olabilir.");
  }
  return value;
}

async function pullProjectText(item, button) {
  const input = item.querySelector('[name="textUrl"]');
  const description = item.querySelector('[name="description"]');
  const url = URL.parse(input.value.trim());
  if (!url || url.protocol !== "https:" || url.username || url.password) {
    announce("Geçerli bir HTTPS metin URL’si girin.", true);
    input.focus();
    return;
  }
  const previousText = description.value;
  button.disabled = true;
  announce("Proje yazısı alınıyor…");
  try {
    const text = await readProjectText(url);
    if (!item.isConnected) return;
    if (description.value !== previousText || URL.parse(input.value.trim())?.href !== url.href) {
      announce("URL veya proje yazısı değişti. Güncel metni almak için yeniden deneyin.", true);
      return;
    }
    description.value = text;
    announce("Metin taslağa alındı. Yayımlamak için değişiklikleri kaydedin.");
  } catch (error) {
    if (!item.isConnected) return;
    const message = error instanceof TypeError
      ? "Metin alınamadı. URL’nin tarayıcıdan erişime (CORS) açık olduğunu kontrol edin."
      : error.name === "TimeoutError" ? "Metin URL’si zamanında yanıt vermedi." : error.message;
    announce(message, true);
  } finally {
    button.disabled = false;
  }
}

const inbox = document.querySelector("#contact-inbox");
const inboxStatus = document.querySelector("#inbox-status");
const inboxList = document.querySelector("#inbox-list");
const inboxMore = document.querySelector("#inbox-more");
let inboxCursor = null;
let inboxLoaded = false;
let inboxLoading = false;

function appendMessage(message) {
  const entry = document.createElement("details");
  entry.className = "reference-fields inbox-message";
  const subject = document.createElement("summary");
  const received = new Date(message.received);
  const date = Number.isNaN(received.valueOf()) ? "" : received.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
  subject.textContent = [message.subject, date].filter(Boolean).join(" · ");
  const sender = document.createElement("p");
  sender.textContent = [message.name, message.email, message.phone].filter(Boolean).join(" · ");
  const content = document.createElement("p");
  content.textContent = message.message;
  entry.append(subject, sender, content);
  inboxList.append(entry);
}

async function loadInbox(reset = false) {
  if (inboxLoading) return;
  if (reset) {
    inboxCursor = null;
    inboxList.replaceChildren();
  }
  inboxLoading = true;
  inboxMore.disabled = true;
  inboxStatus.textContent = "Mesajlar yükleniyor…";
  try {
    const query = inboxCursor ? "?" + new URLSearchParams({ cursor: inboxCursor }) : "";
    const response = await fetch("/api/contact" + query);
    if (!response.ok) throw new Error();
    const data = await response.json();
    data.messages.forEach(appendMessage);
    inboxCursor = data.cursor;
    inboxMore.hidden = !inboxCursor;
    inboxLoaded = true;
    inboxStatus.textContent = inboxList.children.length ? "" : "Henüz iletişim mesajı yok.";
  } catch {
    inboxStatus.textContent = "Mesajlar yüklenemedi. Listeyi yeniden açın veya yenileyin.";
  } finally {
    inboxLoading = false;
    inboxMore.disabled = false;
  }
}

inbox.addEventListener("toggle", () => { if (inbox.open && !inboxLoaded) loadInbox(); });
inboxMore.addEventListener("click", () => loadInbox());
document.querySelector("#inbox-refresh").addEventListener("click", () => loadInbox(true));

function isMediaPath(value) {
  return typeof value === "string" && /^\/medya\/[^/?#]+\.(?:jpe?g|png|webp)$/i.test(value);
}

async function mediaRequest(params = {}, options) {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(query ? `/api/media?${query}` : "/api/media", options);
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Fotoğraf arşivi açılamadı. Yönetim oturumunuzu kontrol edin.");
  }
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error);
  return payload;
}

function setMediaStatus(message, error = false) {
  mediaStatus.textContent = message;
  mediaStatus.classList.toggle("error", error);
}

function addMediaTile(image, session, first = false) {
  if (!isMediaPath(image.url) || session.urls.has(image.url)) return;
  session.urls.add(image.url);
  const tile = document.createElement("article");
  tile.className = "media-tile";
  const picture = new Image();
  picture.src = image.url;
  picture.alt = "";
  picture.loading = "lazy";
  picture.decoding = "async";
  const title = document.createElement("p");
  title.textContent = image.name;
  const action = document.createElement("button");
  action.type = "button";
  action.className = "admin-secondary";
  action.textContent = session.choose ? "Bu fotoğrafı seç" : "Adresi kopyala";
  action.setAttribute("aria-label", `${image.name}: ${action.textContent}`);
  action.addEventListener("click", async () => {
    if (session.choose) {
      session.choose(image);
      mediaDialog.close();
      announce("Fotoğraf seçildi. Sitede kullanmak için değişiklikleri kaydedin.");
      return;
    }
    const address = new URL(image.url, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(address);
      setMediaStatus("Fotoğraf adresi kopyalandı.");
    } catch {
      setMediaStatus(address);
    }
  });
  tile.append(picture, title, action);
  if (first) mediaGrid.prepend(tile);
  else mediaGrid.append(tile);
}

async function loadMedia(session) {
  mediaMore.disabled = true;
  setMediaStatus("Fotoğraflar yükleniyor…");
  try {
    const result = await mediaRequest(session.cursor ? { cursor: session.cursor } : {});
    if (gallery !== session) return;
    result.items.forEach((item) => addMediaTile(item, session));
    session.cursor = result.cursor;
    mediaMore.hidden = !result.cursor;
    setMediaStatus(session.urls.size || result.cursor ? "" : "Henüz fotoğraf yok. Yeni bir fotoğraf yükleyebilirsiniz.");
  } catch (error) {
    if (gallery === session) setMediaStatus(error.message, true);
  } finally {
    if (gallery === session) mediaMore.disabled = false;
  }
}

function openMedia(choose = null) {
  if (mediaDialog.open) return;
  gallery = { choose, cursor: null, urls: new Set() };
  mediaGrid.replaceChildren();
  mediaMore.hidden = true;
  mediaDialog.showModal();
  loadMedia(gallery);
}

document.querySelector("#media-open").addEventListener("click", () => openMedia());
document.querySelector("#media-close").addEventListener("click", () => mediaDialog.close());
mediaDialog.addEventListener("close", () => { if (!mediaDialog.open) gallery = null; });
mediaMore.addEventListener("click", () => { if (gallery) loadMedia(gallery); });
mediaUploadOpen.addEventListener("click", () => mediaUpload.click());
mediaUpload.addEventListener("change", async () => {
  const [file] = mediaUpload.files;
  const session = gallery;
  mediaUpload.value = "";
  if (!file || !session) return;
  if (file.size > 8_000_000) {
    setMediaStatus("Görsel en fazla 8 MB olabilir.", true);
    return;
  }
  mediaUploadOpen.disabled = true;
  setMediaStatus("Fotoğraf R2’ye yükleniyor…");
  try {
    const image = await mediaRequest({ name: file.name }, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (gallery !== session) return;
    addMediaTile(image, session, true);
    setMediaStatus("Fotoğraf arşive eklendi.");
  } catch (error) {
    if (gallery === session) setMediaStatus(error.message, true);
  } finally {
    mediaUploadOpen.disabled = false;
  }
});

document.querySelector("#logo-media").addEventListener("click", () => openMedia((image) => {
  draftLogo = image.url;
  showLogo(logoPreview, draftLogo);
}));
for (const picker of document.querySelectorAll("[data-pick-section]")) {
  const input = sectionInputs.find((field) => field.dataset.section === picker.dataset.pickSection);
  picker.addEventListener("click", () => openMedia((image) => { input.value = image.url; }));
}

function previewLogoSizes() {
  for (const [key, cssProperty] of [["LOGO_DESKTOP_HEIGHT", "--logo-desktop"], ["LOGO_MOBILE_HEIGHT", "--logo-mobile"]]) {
    const input = sectionInputs.find((field) => field.dataset.section === key);
    if (input.value && input.validity.valid) logoPreview.style.setProperty(cssProperty, `${input.valueAsNumber}px`);
  }
}

for (const input of sectionInputs.filter((field) => field.type === "number")) {
  input.addEventListener("input", previewLogoSizes);
}

function fill(settings) {
  draftLogo = settings.logo;
  showLogo(logoPreview, draftLogo);
  editor.replaceChildren();
  settings.references.forEach(addReference);
  for (const input of sectionInputs) {
    const value = settings.sections[input.dataset.section];
    if (input.type === "checkbox") input.checked = value === true;
    else input.value = value ?? "";
  }
  previewLogoSizes();
}

function draft() {
  return {
    version: 1,
    referenceCatalog: 1,
    logo: draftLogo,
    sections: Object.fromEntries(sectionInputs.map((input) => [input.dataset.section, input.type === "checkbox" ? input.checked : input.value.trim()])),
    references: [...editor.children].map((item) =>
      Object.fromEntries(fields.map(({ key }) => [key, item.querySelector(`[name="${key}"]`).value.trim()])),
    ),
  };
}

async function openAdmin() {
  if (dialog.open) return;
  dialog.showModal();
  if (current) return;
  form.inert = true;
  status.textContent = "Ayarlar yükleniyor…";
  try {
    current = await requestSettings();
    fill(current.settings);
    announce("");
  } catch (error) {
    announce(error.message, true);
  } finally {
    form.inert = !current;
  }
}

document.querySelector("#admin-open").addEventListener("click", openAdmin);
document.querySelector("#admin-close").addEventListener("click", () => dialog.close());

function imageAsWebP(file) {
  if (file.size > 8_000_000) throw new Error("Logo dosyası en fazla 8 MB olabilir.");
  const url = URL.createObjectURL(file);
  const picture = new Image();
  picture.src = url;
  return picture.decode().then(() => {
    const canvas = document.createElement("canvas");
    const factor = Math.min(1, 800 / picture.naturalWidth, 320 / picture.naturalHeight);
    canvas.width = Math.max(1, Math.round(picture.naturalWidth * factor));
    canvas.height = Math.max(1, Math.round(picture.naturalHeight * factor));
    canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
    const logo = canvas.toDataURL("image/webp", 0.88);
    if (!logo.startsWith(imagePrefix)) throw new Error("Bu tarayıcı logoyu WebP biçimine dönüştüremedi.");
    return logo;
  }).finally(() => URL.revokeObjectURL(url));
}

logoFile.addEventListener("change", async () => {
  const [file] = logoFile.files;
  if (!file) return;
  processingLogo = true;
  form.inert = true;
  try {
    draftLogo = await imageAsWebP(file);
    showLogo(logoPreview, draftLogo);
    announce("Logo hazır. Yayımlamak için değişiklikleri kaydedin.");
  } catch (error) {
    announce(error instanceof DOMException ? "Görsel açılamadı. PNG, JPEG, WebP veya SVG kullanın." : error.message, true);
  } finally {
    logoFile.value = "";
    processingLogo = false;
    form.inert = false;
  }
});

document.querySelector("#logo-reset").addEventListener("click", () => {
  draftLogo = null;
  showLogo(logoPreview, draftLogo);
  announce("Varsayılan logo seçildi.");
});
document.querySelector("#reference-add").addEventListener("click", () => {
  if (editor.children.length >= 150) return announce("En fazla 150 referans ekleyebilirsiniz.", true);
  const item = addReference();
  item.open = true;
  item.querySelector("input").focus();
});

function isImport(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.references) || data.references.length > 150) return false;
  if (data.logo !== null && !isMediaPath(data.logo) && (typeof data.logo !== "string" || !data.logo.startsWith(imagePrefix) || data.logo.length > 600_000)) return false;
  if (data.sections !== undefined) {
    if (!data.sections || typeof data.sections !== "object" || Array.isArray(data.sections)) return false;
    if (sectionInputs.some((input) => {
      const value = data.sections[input.dataset.section];
      if (value === undefined) return false;
      return input.type === "checkbox" ? typeof value !== "boolean" : typeof value !== "string" || value.length > Number(input.dataset.max);
    })) return false;
  }
  return data.references.every((project) => project && fields.every(({ key, type, limit, optional }) =>
    ((optional || type === "url" || type === "image") && project[key] == null) || (typeof project[key] === "string" && project[key].length <= limit),
  ));
}

document.querySelector("#json-import").addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async () => {
  const [file] = importFile.files;
  if (!file) return;
  form.inert = true;
  try {
    if (file.size > 3_000_000) throw new Error("JSON dosyası en fazla 3 MB olabilir.");
    const imported = JSON.parse(await file.text());
    if (!isImport(imported)) throw new Error("Dosya, SemtaComTr ayar biçimiyle uyumlu değil.");
    fill({ ...imported, sections: { ...draft().sections, ...imported.sections } });
    announce("Ayarlar taslağa aktarıldı. Yayımlamak için değişiklikleri kaydedin.");
  } catch (error) {
    announce(error instanceof SyntaxError ? "JSON dosyası okunamadı." : error.message, true);
  } finally {
    importFile.value = "";
    form.inert = false;
  }
});

document.querySelector("#json-export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(draft(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const download = document.createElement("a");
  download.href = url;
  download.download = "SemtaComTr-ayarlar.json";
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce("Site metinleri, logo ve referanslar JSON dosyasına aktarıldı.");
});

form.addEventListener("invalid", (event) => {
  for (let section = event.target.closest("details"); section; section = section.parentElement.closest("details")) section.open = true;
}, true);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!current || processingLogo || saveButton.disabled) return;
  form.inert = true;
  saveButton.disabled = true;
  announce("Değişiklikler kaydediliyor…");
  try {
    current = await requestSettings({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision: current.revision, settings: draft() }),
    });
    fill(current.settings);
    const logo = current.settings.logo;
    showLogo(siteBrand, isMediaPath(logo) ? logo : logo ? `/site-logo.webp?rev=${current.revision}` : null);
    saved = true;
    announce("Değişiklikler kaydedildi.");
  } catch (error) {
    announce(error.message, true);
  } finally {
    form.inert = false;
    saveButton.disabled = false;
    if (dialog.open) saveButton.focus();
  }
});

dialog.addEventListener("close", () => {
  if (!saved) return;
  if (dialog.hasAttribute("data-auto-open")) window.location.replace("/");
  else window.location.reload();
});

if (dialog.hasAttribute("data-auto-open")) openAdmin();
