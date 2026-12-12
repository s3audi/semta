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
const fields = [
  { key: "title", label: "Proje adı", limit: 100 },
  { key: "category", label: "Kategori", limit: 55 },
  { key: "description", label: "Proje yazısı", control: "textarea", limit: 2000 },
  { key: "imageUrl", label: "Görsel URL’si", type: "url", limit: 2048 },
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
  const item = document.createElement("fieldset");
  item.className = "reference-fields";
  const legend = document.createElement("legend");
  legend.textContent = project.title || "Yeni referans";
  item.append(legend);
  for (const field of fields) {
    const label = document.createElement("label");
    label.textContent = field.label;
    const input = document.createElement(field.control ?? "input");
    input.name = field.key;
    input.maxLength = field.limit;
    input.required = field.type !== "url";
    if (field.type) input.type = field.type;
    if (field.control === "textarea") input.rows = 3;
    input.value = project[field.key] ?? "";
    label.append(input);
    item.append(label);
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
}

function draft() {
  return {
    version: 1,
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
  if (editor.children.length >= 100) return announce("En fazla 100 referans ekleyebilirsiniz.", true);
  addReference().querySelector("input").focus();
});

function isImport(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.references) || data.references.length > 100) return false;
  if (data.logo !== null && (typeof data.logo !== "string" || !data.logo.startsWith(imagePrefix) || data.logo.length > 600_000)) return false;
  if (data.sections !== undefined) {
    if (!data.sections || typeof data.sections !== "object" || Array.isArray(data.sections)) return false;
    if (sectionInputs.some((input) => {
      const value = data.sections[input.dataset.section];
      if (value === undefined) return false;
      return input.type === "checkbox" ? typeof value !== "boolean" : typeof value !== "string" || value.length > input.maxLength;
    })) return false;
  }
  return data.references.every((project) => project && fields.every(({ key, type, limit }) =>
    (type === "url" && project[key] == null) || (typeof project[key] === "string" && project[key].length <= limit),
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
  const section = event.target.closest("details");
  if (section) section.open = true;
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
    showLogo(siteBrand, current.settings.logo ? `/site-logo.webp?rev=${current.revision}` : null);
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
