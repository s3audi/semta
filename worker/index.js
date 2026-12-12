const contactPrefix = "semtacomtr/messages/";
const settingsKey = "semtacomtr/settings-v1.json";
const maxBodyBytes = 3_000_000;
const mediaPrefix = "Semta/";
const mediaRoute = "/medya/";
const maxImageBytes = 8_000_000;
const mediaTypes = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
const defaultLogo = '<span class="mark" aria-hidden="true"></span><span class="brand-name">SEMTA<small>ELEKTRİK İNŞAAT</small></span>';
const sectionFields = assets.sectionGroups.flatMap((group) => group.fields);
const sectionDefaults = Object.fromEntries(sectionFields.map(({ key, value }) => [key, value]));
const defaultSettings = { version: 1, referenceCatalog: 1, logo: null, references: assets.defaults, sections: sectionDefaults };
const imagePrefix = "data:image/webp;base64,";
const files = {
  "/styles.css": [assets.css, "text/css; charset=utf-8"],
  "/admin.js": [assets.client, "text/javascript; charset=utf-8"],
  "/styles-v3.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v5.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v6.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v7.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v8.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v9.css": [assets.css, "text/css; charset=utf-8"],
  "/admin-v3.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v4.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v5.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v6.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v7.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v8.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v9.js": [assets.client, "text/javascript; charset=utf-8"],
  "/site-navigation.js": [assets.navigation, "text/javascript; charset=utf-8"],
  "/hero-slides.js": [assets.heroScript, "text/javascript; charset=utf-8"],
  "/hero-slides-v9.js": [assets.heroScript, "text/javascript; charset=utf-8"],
  "/admin-shortcut.js": [assets.shortcut, "text/javascript; charset=utf-8"],
  "/favicon.png": [decodeBase64(assets.favicon), "image/png"],
  "/istanbul-finans-merkezi.webp": [decodeBase64(assets.hero), "image/webp"],
};

function decodeBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

function escapeHtml(value) {
  const escaped = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (character) => escaped[character]);
}

function render(template, values) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => values[key] ?? "");
}

function renderProject(project, featured) {
  const title = escapeHtml(project.title);
  const details = `<p class="project-type">${escapeHtml(project.category)}</p>
    <h3>${title}</h3>
    <p class="project-description">${escapeHtml(project.description)}</p>`;
  const link = project.url
    ? `<a class="text-link" href="${escapeHtml(project.url)}" aria-label="${title} proje yazısını okuyun">Proje yazısını okuyun</a>`
    : "";
  const year = project.year ? `<span class="project-year">${escapeHtml(project.year)}</span>` : "";
  if (!featured) return `<li class="catalog-row">${year}<div>${details}${link}</div></li>`;

  const image = project.imageUrl ? `<img src="${escapeHtml(project.imageUrl)}" alt="" decoding="async" referrerpolicy="no-referrer">` : "";
  const hover = project.hoverImageUrl ? `<img class="rollover-image" src="${escapeHtml(project.hoverImageUrl)}" alt="" decoding="async" referrerpolicy="no-referrer">` : "";
  const picture = hover
    ? `<div class="reference-picture"><button type="button" class="reference-image-toggle" data-rollover aria-pressed="false" aria-label="${title} için ikinci görseli göster">${image}${hover}<span>İkinci görsel</span></button></div>`
    : `<div class="reference-picture">${image}</div>`;
  return `<article class="reference-card">${picture}<div class="reference-card-copy">${year}${details}${link}</div></article>`;
}

function renderProjects(references) {
  if (!references.length) return "<p>Henüz referans eklenmedi.</p>";
  const featured = references.slice(0, 3);
  const rest = references.slice(3);
  return `<div class="featured-references">${featured.map((project) => renderProject(project, true)).join("")}</div>` +
    (rest.length ? `<section class="catalog-list" aria-labelledby="catalog-title"><h2 id="catalog-title">Diğer referanslar</h2><ul>${rest.map((project) => renderProject(project, false)).join("")}</ul></section>` : "");
}

function getSlides(sections) {
  const slides = [{
    src: sections.HERO_IMAGE_URL || "/medya/istanbul-finans-merkezi.webp",
    caption: sections.HERO_IMAGE_URL ? sections.HERO_IMAGE_CAPTION : "İstanbul Finans Merkezi",
  }];
  for (const number of [2, 3, 4]) {
    const src = sections[`HERO_IMAGE_${number}`];
    if (src) slides.push({ src, caption: sections[`HERO_CAPTION_${number}`] });
  }
  return slides;
}

function renderSlides(slides) {
  return slides.map(({ src, caption }, index) => {
    const lazy = index ? ' loading="lazy"' : ' fetchpriority="high"';
    const label = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : "";
    return `<figure class="hero-photo" data-slide${index ? " hidden" : ""}><img src="${escapeHtml(src)}" alt=""${lazy} referrerpolicy="no-referrer">${label}</figure>`;
  }).join("");
}

function renderSlideControls(slides) {
  if (slides.length < 2) return "";
  const dots = slides.map(({ caption }, index) =>
    `<button type="button" class="slide-dot" data-slide-to="${index}" aria-label="${index + 1}. görsel${caption ? `: ${escapeHtml(caption)}` : ""}"${index ? "" : ' aria-current="true"'}></button>`,
  ).join("");
  return `<div class="wrap slideshow-control-wrap"><div class="slideshow-controls" role="group" aria-label="Kapak görselleri">
    <button type="button" data-slide-prev aria-label="Önceki görsel">‹</button>${dots}<button type="button" data-slide-next aria-label="Sonraki görsel">›</button>
    <button type="button" data-slide-play aria-label="Slayt gösterisini duraklat" aria-pressed="false">Ⅱ</button>
  </div><p class="visually-hidden" data-slide-status role="status"></p></div>`;
}

function sectionThumbnail(area) {
  const bands = area === "references" || area === "reference-hero"
    ? ["header", "reference-hero", "references", "footer"]
    : ["header", "hero", "expertise", "about", "contact", "footer"];
  return `<span class="admin-thumbnail" aria-hidden="true">${bands.map((band) =>
    `<span class="admin-thumbnail-band thumbnail-${band}${band === area ? " thumbnail-active" : ""}"></span>`,
  ).join("")}</span>`;
}

function renderSectionFields() {
  return assets.sectionGroups.map(({ title, area, fields }, index) => {
    const controls = fields.map(({ key, label, type, min, max, optional, options }) => {
      if (type === "checkbox") {
        return `<label class="admin-toggle"><input data-section="${key}" type="checkbox"> ${escapeHtml(label)}</label>`;
      }
      if (type === "select") {
        const choices = Object.entries(options).map(([value, text]) => `<option value="${value}">${escapeHtml(text)}</option>`).join("");
        return `<label>${escapeHtml(label)}<select data-section="${key}" data-max="24">${choices}</select></label>`;
      }
      const limit = type === "number" ? `min="${min}" max="${max}" step="1"` : `maxlength="${max}"`;
      const attributes = `data-section="${key}" data-max="${max}" ${limit}${optional ? "" : " required"}`;
      if (type === "image") {
        return `<label>${escapeHtml(label)}<input ${attributes} type="text" inputmode="url"></label><button type="button" class="admin-secondary media-picker" data-pick-section="${key}">R2’den görsel seç</button>`;
      }
      return `<label>${escapeHtml(label)}${type === "textarea"
        ? `<textarea ${attributes} rows="3"></textarea>`
        : `<input ${attributes} type="${type ?? "text"}">`}</label>`;
    }).join("");
    return `<details class="admin-section"${index === 0 ? " open" : ""}><summary>${sectionThumbnail(area)}<span>${escapeHtml(title)}</span></summary><fieldset aria-label="${escapeHtml(title)}">${controls}</fieldset></details>`;
  }).join("");
}

const contentPages = {
  "/hizmetlerimiz": {
    title: "Hizmetlerimiz",
    description: "Elektrik taahhüt, projelendirme, otomasyon ve enerji sistemleri.",
    template: assets.services,
  },
  "/kurumsal": {
    title: "Kurumsal",
    description: "Semta Elektrik İnşaat’ın geçmişi, çalışma yaklaşımı ve kurumsal kataloğu.",
    template: assets.about,
  },
  "/iletisim": {
    title: "İletişim",
    description: "Proje ve iş birliği talepleriniz için Semta Elektrik İnşaat merkez ofisi.",
    template: assets.contact,
  },
};
const slideEffects = { fade: true, slide: true, zoom: true, none: true };
const publicPaths = new Set(["/", "/referanslar", "/yonetim", ...Object.keys(contentPages), ...Object.keys(assets.legal)]);

function renderLegalContent(page) {
  const sections = page.sections.map(([title, body]) =>
    `<section><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p></section>`,
  ).join("");
  const links = '<a class="text-link" href="/iletisim">İletişim bilgileri</a>';
  const application = page === assets.legal["/kvkk/basvuru"] ? "" : ' · <a class="text-link" href="/kvkk/basvuru">KVKK başvuru yolları</a>';
  return `<article class="section"><div class="wrap legal-copy">${sections}<p>${links}${application}</p></div></article>`;
}

function contactStatus(value) {
  if (value === "alindi") return '<p class="contact-feedback" role="status">Mesajınız alındı.</p>';
  if (value === "eksik") return '<p class="contact-feedback error" role="alert">Bilgileri kontrol edip mesajınızı yeniden gönderin.</p>';
  if (value === "hata") return '<p class="contact-feedback error" role="alert">Mesaj kaydedilemedi. Tekrar deneyin veya ekranın sağındaki iletişim bilgilerini kullanın.</p>';
  return "";
}

function handlePage(path, settings, canManage, status) {
  const isReferences = path === "/referanslar";
  const home = path === "/" || path === "/yonetim";
  const page = contentPages[path] ?? assets.legal[path];
  const current = (target) => target === path ? 'aria-current="page"' : "";
  const header = render(assets.header, {
    LOGO: settings.logo
      ? `<img class="custom-logo" src="${mediaNameFromPath(settings.logo) ? escapeHtml(settings.logo) : "/site-logo.webp"}" alt="" width="240" height="72">`
      : defaultLogo,
    HOME_CURRENT: current("/"),
    ABOUT_CURRENT: current("/kurumsal"),
    SERVICES_CURRENT: current("/hizmetlerimiz"),
    CONTACT_CURRENT: current("/iletisim"),
    REFERENCES_CURRENT: current("/referanslar"),
  });
  const { sections } = settings;
  const slides = home ? getSlides(sections) : [];
  const desktopLogo = validatedInteger(sections.LOGO_DESKTOP_HEIGHT, 24, 120, 48);
  const mobileLogo = validatedInteger(sections.LOGO_MOBILE_HEIGHT, 20, 88, 37);
  const copy = Object.fromEntries(sectionFields.filter(({ type }) => type !== "checkbox").map(({ key }) => [key, escapeHtml(sections[key]).replace(/\r?\n/g, "<br>")]));
  const footer = render(assets.footer, {
    FOOTER_TEXT: copy.FOOTER_TEXT,
    FOOTER_CREDIT: sections.FOOTER_CREDIT_VISIBLE && copy.FOOTER_CREDIT_LABEL
      ? sections.FOOTER_CREDIT_URL
        ? `<a href="${escapeHtml(sections.FOOTER_CREDIT_URL)}">${copy.FOOTER_CREDIT_LABEL}</a>`
        : `<span>${copy.FOOTER_CREDIT_LABEL}</span>`
      : "",
    FOOTER_LINK: sections.FOOTER_LINK_URL
      ? `<a href="${escapeHtml(sections.FOOTER_LINK_URL)}">${copy.FOOTER_LINK_LABEL}</a>`
      : "",
    ADMIN_BUTTON: canManage
      ? '<button type="button" class="admin-launch" id="admin-open" aria-keyshortcuts="Control+Alt+Shift+E">Yönetim</button>'
      : '<a class="admin-launch" id="admin-open" href="/yonetim" aria-keyshortcuts="Control+Alt+Shift+E">Yönetim</a>',
  });
  const admin = path === "/yonetim" ? assets.admin.replace("<dialog ", "<dialog data-auto-open ") : assets.admin;
  const referenceCaption = sections.REF_IMAGE ? sections.REF_CAPTION : sections.REF_CAPTION || "İstanbul Finans Merkezi";
  const values = {
    ...copy,
    LOGO_SIZES: `--logo-desktop:${desktopLogo}px;--logo-mobile:${mobileLogo}px`,
    HERO_SLIDES: renderSlides(slides),
    HERO_CONTROLS: renderSlideControls(slides),
    HERO_INTERVAL_MS: String(1000 * validatedInteger(sections.HERO_INTERVAL, 2, 30, 7)),
    HERO_EFFECT: Object.hasOwn(slideEffects, sections.HERO_EFFECT) ? sections.HERO_EFFECT : "fade",
    HERO_EFFECT_DURATION: String(validatedInteger(sections.HERO_EFFECT_DURATION, 150, 999, 520)),
    REF_COVER_SRC: escapeHtml(sections.REF_IMAGE || "/medya/istanbul-finans-merkezi.webp"),
    REF_COVER_CAPTION: referenceCaption ? `<figcaption>${escapeHtml(referenceCaption)}</figcaption>` : "",
    PAGE_SCRIPT: isReferences || slides.length > 1 ? '<script type="module" src="/hero-slides-v9.js"></script>' : "",
    CONTACT_STATUS: contactStatus(status),
    CONTACT_MAP_ADDRESS: escapeHtml(sections.CONTACT_ADDRESS.replace(/\s+/g, " ")),
    CONTACT_MAP_QUERY: escapeHtml(encodeURIComponent(sections.CONTACT_ADDRESS.replace(/\s+/g, " "))),
    CONTACT_EMAIL_HREF: sections.CONTACT_EMAIL.split("@").map(encodeURIComponent).join("@"),
    CONTACT_TEL_HREF: sections.CONTACT_PHONE.replace(/[^+0-9]/g, ""),
    HEADER: header,
    FOOTER: footer,
    ADMIN: canManage ? render(admin, {
      SECTION_FIELDS: renderSectionFields(),
      LOGO_THUMBNAIL: sectionThumbnail("header"),
      REFERENCES_THUMBNAIL: sectionThumbnail("references"),
    }) : "",
    PROJECTS: isReferences ? renderProjects(settings.references) : "",
  };
  if (page) {
    return render(assets.contentPage, {
      ...values,
      PAGE_TITLE: escapeHtml(page.title),
      PAGE_DESCRIPTION: escapeHtml(page.description),
      PAGE_CONTENT: page.template ? render(page.template, values) : renderLegalContent(page),
    });
  }
  return render(isReferences ? assets.references : assets.home, values);
}

async function ownerIsSignedIn(request, env) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 20) return false;
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Basic ") || authorization.length > 768) return false;
  try {
    const supplied = new TextDecoder("utf-8", { fatal: true }).decode(decodeBase64(authorization.slice(6)));
    const separator = supplied.indexOf(":");
    if (separator < 0 || supplied.slice(0, separator) !== "semta") return false;
    const encoder = new TextEncoder();
    const hmac = { name: "HMAC", hash: "SHA-256" };
    const expectedKey = await crypto.subtle.importKey("raw", encoder.encode(env.ADMIN_PASSWORD), hmac, false, ["verify"]);
    const suppliedKey = await crypto.subtle.importKey("raw", encoder.encode(supplied.slice(separator + 1)), hmac, false, ["sign"]);
    const challenge = encoder.encode("SemtaComTr admin authentication");
    const signature = await crypto.subtle.sign("HMAC", suppliedKey, challenge);
    return await crypto.subtle.verify("HMAC", expectedKey, signature, challenge);
  } catch {
    return false;
  }
}

function adminRequired(env) {
  const headers = { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" };
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 20) {
    return new Response("Yönetim parolası henüz yapılandırılmadı.", { status: 503, headers });
  }
  headers["WWW-Authenticate"] = 'Basic realm="SemtaComTr", charset="UTF-8"';
  return new Response("Yönetim paneline giriş gerekli.", { status: 401, headers });
}

async function loadSettings(bucket) {
  const object = await bucket.get(settingsKey);
  if (!object) return { revision: null, settings: defaultSettings };
  const saved = await object.json();
  return { revision: object.etag, settings: {
    ...saved,
    references: saved.referenceCatalog === 1 ? saved.references : mergeCatalog(saved.references ?? []),
    sections: { ...sectionDefaults, ...saved.sections },
  } };
}

function validateLogo(logo) {
  if (logo === null || mediaNameFromPath(logo)) return logo;
  if (typeof logo !== "string" || !logo.startsWith(imagePrefix) || logo.length > 600_000) {
    throw new Error("Logo, geçerli bir WebP dosyası olmalıdır.");
  }
  const base64 = logo.slice(imagePrefix.length);
  const bytes = atob(base64);
  if (btoa(bytes) !== base64 || !bytes.startsWith("RIFF") || bytes.slice(8, 12) !== "WEBP" || bytes.length < 20) {
    throw new Error("Logo dosyasının biçimi geçersiz.");
  }
  return logo;
}

function textField(value, limit, label) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > limit) {
    throw new Error(`${label} boş bırakılamaz ve en fazla ${limit} karakter olabilir.`);
  }
  return value.trim();
}

function validateUrl(value, label) {
  if (value === "") return "";
  if (typeof value !== "string" || value.length > 2048) throw new Error(`${label} geçersiz.`);
  const url = URL.parse(value);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.href.length > 2048) {
    throw new Error(`${label} geçerli bir HTTPS adresi olmalıdır.`);
  }
  return url.href;
}

function imageType(name) {
  if (!name || name.length > 240 || /[/\\\x00-\x1f\x7f]/.test(name)) return null;
  const extension = name.split(".").at(-1).toLowerCase();
  return name.includes(".") && Object.hasOwn(mediaTypes, extension) ? mediaTypes[extension] : null;
}

function mediaUrl(name) {
  return mediaRoute + encodeURIComponent(name);
}

function mediaNameFromPath(path) {
  if (typeof path !== "string" || !path.startsWith(mediaRoute)) return null;
  try {
    const name = decodeURIComponent(path.slice(mediaRoute.length));
    return imageType(name) && mediaUrl(name) === path ? name : null;
  } catch {
    return null;
  }
}

function validateImageUrl(value, label) {
  return mediaNameFromPath(value) ? value : validateUrl(value, label);
}

function titleKey(title) {
  return title.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function mergeCatalog(existing) {
  const sourceByTitle = new Map(assets.defaults.map((project) => [titleKey(project.title), project]));
  const updated = existing.map((project) => {
    const key = titleKey(project.title);
    const base = sourceByTitle.get(key);
    if (!base) return project;
    const oldArticle = "https://semta.com.tr/istanbul-finans-merkezi-t-c-merkez-bankasi/";
    return { ...base, ...project,
      ...(project.url === oldArticle ? { url: base.url } : {}),
      year: project.year || base.year,
      imageUrl: project.imageUrl || base.imageUrl || "",
      hoverImageUrl: project.hoverImageUrl || base.hoverImageUrl || "",
    };
  });
  const [one, two, three, ...rest] = updated;
  const lead = [one, two, three].filter(Boolean);
  const leadKeys = new Set(lead.map((project) => titleKey(project.title)));
  const restByTitle = new Map(rest.map((project) => [titleKey(project.title), project]));
  const source = assets.defaults.filter((project) => !leadKeys.has(titleKey(project.title)))
    .map((project) => restByTitle.get(titleKey(project.title)) ?? project);
  const custom = rest.filter((project) => !sourceByTitle.has(titleKey(project.title)));
  return [...lead, ...source, ...custom];
}

function validatedInteger(value, min, max, fallback) {
  const height = typeof value === "string" && /^\d{1,3}$/.test(value) ? Number(value) : fallback;
  return Number.isInteger(height) && height >= min && height <= max ? height : fallback;
}

function validateSections(input, fallback) {
  if (input === undefined) return fallback;
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Site metinlerinin biçimi geçersiz.");
  const sections = Object.fromEntries(sectionFields.map(({ key, optional, label, min, max, type, options }) => {
    const value = Object.hasOwn(input, key) ? input[key] : fallback[key];
    if (type === "checkbox") {
      if (typeof value !== "boolean") throw new Error(`${label} alanı açık veya kapalı olmalıdır.`);
      return [key, value];
    }
    if (optional && typeof value === "string" && !value.trim()) return [key, ""];
    if (type === "select") {
      if (typeof value !== "string" || !Object.hasOwn(options, value)) throw new Error(`${label} geçersiz.`);
      return [key, value];
    }
    if (type === "number") {
      const number = validatedInteger(value, min, max, null);
      if (number === null) throw new Error(`${label} için ${min}–${max} arasında tam sayı girin.`);
      return [key, String(number)];
    }
    const text = textField(value, max, label);
    if (type === "url") return [key, validateUrl(text, label)];
    if (type === "image") return [key, validateImageUrl(text, label)];
    if (type === "email" && !/^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(text)) {
      throw new Error("Geçerli bir e-posta adresi girin.");
    }
    if (type === "tel" && (!/^\+?[0-9(). -]+$/.test(text) || text.replace(/\D/g, "").length < 5)) {
      throw new Error("Geçerli bir telefon numarası girin.");
    }
    return [key, text];
  }));
  if (Boolean(sections.FOOTER_LINK_LABEL) !== Boolean(sections.FOOTER_LINK_URL)) {
    throw new Error("Alt bilgi bağlantısının adını ve adresini birlikte girin.");
  }
  return sections;
}

function validateSettings(input, currentSections) {
  if (!input || input.version !== 1 || !Array.isArray(input.references) || input.references.length > 150) {
    throw new Error("Sürüm 1 biçiminde ve en fazla 150 referans içeren bir JSON dosyası kullanın.");
  }
  const references = input.references.map((project, index) => {
    if (!project || typeof project !== "object") throw new Error("Referans biçimi geçersiz.");
    const label = `${index + 1}. referans`;
    return {
      title: textField(project.title, 100, `${label} başlığı`),
      category: textField(project.category, 55, `${label} kategorisi`),
      year: project.year ? textField(project.year, 24, `${label} dönemi`) : "",
      description: textField(project.description, 2000, `${label} açıklaması`),
      url: validateUrl(project.url ?? "", `${label} proje bağlantısı`),
      imageUrl: validateImageUrl(project.imageUrl ?? "", `${label} görsel URL’si`),
      hoverImageUrl: validateImageUrl(project.hoverImageUrl ?? "", `${label} ikinci görsel URL’si`),
      textUrl: validateUrl(project.textUrl ?? "", `${label} metin URL’si`),
    };
  });
  return { version: 1, referenceCatalog: 1, logo: validateLogo(input.logo), references, sections: validateSections(input.sections, currentSections) };
}

async function readJson(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("JSON içeriği boş.");
  const decoder = new TextDecoder();
  let size = 0;
  let content = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(content + decoder.decode());
    size += value.byteLength;
    if (size > maxBodyBytes) {
      await reader.cancel();
      throw new Error("JSON dosyası en fazla 3 MB olabilir.");
    }
    content += decoder.decode(value, { stream: true });
  }
}

function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function settingsRoute(request, env, canManage, origin) {
  if (!canManage) return json({ error: "Site yönetimi için yetkiniz yok." }, 403);
  if (request.method === "GET") return json(await loadSettings(env.BUCKET));
  if (request.method !== "POST") return json({ error: "Yöntem desteklenmiyor." }, 405);
  if (request.headers.get("Origin") !== origin || !request.headers.get("Content-Type")?.startsWith("application/json")) {
    return json({ error: "İstek doğrulanamadı." }, 403);
  }

  let revision;
  let settings;
  try {
    const submitted = await readJson(request);
    revision = submitted.revision;
    if (revision !== null && (typeof revision !== "string" || !/^[0-9a-f]{32}$/i.test(revision))) {
      throw new Error("Sürüm bilgisi geçersiz. Yönetim menüsünü yeniden açın.");
    }
    const { settings: current } = await loadSettings(env.BUCKET);
    settings = validateSettings(submitted.settings, current.sections);
  } catch (error) {
    return json({ error: error instanceof SyntaxError ? "JSON dosyası okunamadı." : error.message }, 400);
  }
  const onlyIf = new Headers(revision === null ? { "If-None-Match": "*" } : { "If-Match": `"${revision}"` });
  const stored = await env.BUCKET.put(settingsKey, JSON.stringify(settings), { onlyIf });
  if (!stored) return json({ error: "Ayarlar başka bir sekmede değişti. Taslağınızı JSON olarak dışa aktarabilir ve sayfayı yenileyebilirsiniz." }, 409);
  return json({ revision: stored.etag, settings });
}

function matchesImage(bytes, type) {
  const signature = (...values) => values.every((value, index) => bytes[index] === value);
  if (type === "image/jpeg") return signature(255, 216, 255);
  if (type === "image/png") return signature(137, 80, 78, 71, 13, 10, 26, 10);
  return signature(82, 73, 70, 70) && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80;
}

function mediaItem(object) {
  const name = object.key.slice(mediaPrefix.length);
  return { url: mediaUrl(name), name: object.customMetadata?.name || name };
}

async function mediaLibrary(request, url, bucket, canManage) {
  if (!canManage) return json({ error: "Fotoğraf arşivine erişim yetkiniz yok." }, 403);
  if (request.method === "GET") {
    const cursor = url.searchParams.get("cursor") || undefined;
    const results = await bucket.list({
      prefix: mediaPrefix,
      delimiter: "/",
      limit: 40,
      cursor,
      include: ["customMetadata"],
    });
    const items = results.objects.filter((object) => imageType(object.key.slice(mediaPrefix.length))).map(mediaItem);
    if (!cursor) {
      const listed = new Set(items.map((item) => item.url));
      for (const name of Object.keys(assets.seededMedia)) {
        const url = mediaUrl(name);
        if (!listed.has(url)) items.push({ name, url });
      }
    }
    return json({ items, cursor: results.truncated ? results.cursor : null });
  }
  if (request.method !== "POST") return json({ error: "Yöntem desteklenmiyor." }, 405);
  if (request.headers.get("Origin") !== url.origin) return json({ error: "İstek doğrulanamadı." }, 403);

  const type = request.headers.get("Content-Type");
  const extension = Object.keys(mediaTypes).find((key) => mediaTypes[key] === type);
  if (!extension || !request.body) return json({ error: "JPEG, PNG veya WebP yükleyin." }, 415);
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxImageBytes) {
      await reader.cancel();
      return json({ error: "Görsel en fazla 8 MB olabilir." }, 413);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (!matchesImage(bytes, type)) return json({ error: "Görselin dosya biçimi geçersiz." }, 415);

  const downloadName = url.searchParams.get("name")?.split(/[/\\]/).at(-1)?.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 160);
  const base = (downloadName ?? "").replace(/\.[^.]*$/, "").toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const name = `${base || "fotograf"}-${crypto.randomUUID()}.${extension}`;
  const stored = await bucket.put(mediaPrefix + name, bytes, {
    httpMetadata: { contentType: type },
    customMetadata: { name: downloadName || name },
  });
  return json(mediaItem(stored), 201);
}

async function storeSeedImage(bucket, name, contents) {
  await bucket.put(mediaPrefix + name, contents, {
    onlyIf: new Headers({ "If-None-Match": "*" }),
    httpMetadata: { contentType: "image/webp" },
  });
}

async function serveMedia(request, path, bucket, ctx) {
  const name = mediaNameFromPath(path);
  const head = request.method === "HEAD";
  if (!name) return new Response(null, { status: 404 });
  const key = mediaPrefix + name;
  const object = head ? await bucket.head(key) : await bucket.get(key);
  if (!object && !Object.hasOwn(assets.seededMedia, name)) return new Response(null, { status: 404 });
  const bundled = object ? null : decodeBase64(assets.seededMedia[name]);
  if (bundled) {
    const write = storeSeedImage(bucket, name, bundled).catch((error) => console.error("R2 image seed failed", name, error));
    if (ctx) ctx.waitUntil(write);
    else await write;
  }
  return new Response(head ? null : object?.body ?? bundled, {
    headers: {
      "Content-Type": imageType(name),
      "Content-Length": String(object?.size ?? bundled.byteLength),
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function contactRedirect(siteUrl, result) {
  return Response.redirect(new URL(`/iletisim?durum=${result}`, siteUrl), 303);
}

async function submitContact(request, url, bucket) {
  const type = request.headers.get("Content-Type") ?? "";
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (request.headers.get("Origin") !== url.origin || !type.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
    return new Response(null, { status: 403 });
  }

  let fields;
  try {
    const reader = request.body?.getReader();
    if (!reader) return contactRedirect(url, "eksik");
    const decoder = new TextDecoder();
    let query = "";
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 45_000) {
        await reader.cancel();
        return contactRedirect(url, "eksik");
      }
      query += decoder.decode(value, { stream: true });
    }
    fields = new URLSearchParams(query + decoder.decode());
  } catch {
    return contactRedirect(url, "eksik");
  }
  if (fields.get("website")) return contactRedirect(url, "alindi");

  const record = {};
  try {
    for (const [key, max] of [["name", 100], ["email", 160], ["subject", 120], ["message", 3000]]) {
      record[key] = textField(fields.get(key), max, key);
    }
    const phone = fields.get("phone")?.trim() || "";
    if (phone.length > 35 || !/^[+0-9(). -]*$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
      return contactRedirect(url, "eksik");
    }
    record.phone = phone;
  } catch {
    return contactRedirect(url, "eksik");
  }

  record.received = new Date().toISOString();
  const sortKey = String(9_999_999_999_999 - Date.now()).padStart(13, "0");
  const key = `${contactPrefix}${sortKey}-${crypto.randomUUID()}.json`;
  try {
    await bucket.put(key, JSON.stringify(record), { httpMetadata: { contentType: "application/json" } });
    return contactRedirect(url, "alindi");
  } catch {
    return contactRedirect(url, "hata");
  }
}

async function contactInbox(request, url, bucket, canManage) {
  if (!canManage) return json({ error: "Yönetim erişimi gerekli." }, 403);
  if (request.method !== "GET") return new Response(null, { status: 405 });
  const cursor = url.searchParams.get("cursor") || undefined;
  const listed = await bucket.list({ prefix: contactPrefix, limit: 15, cursor });
  const items = await Promise.all(listed.objects.map(async ({ key }) => {
    const object = await bucket.get(key);
    return object ? object.json() : null;
  }));
  return json({ messages: items.filter(Boolean), cursor: listed.truncated ? listed.cursor : null });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/iletisim/mesaj") return await submitContact(request, url, env.BUCKET);
      const canManage = await ownerIsSignedIn(request, env);
      if (url.pathname === "/api/contact") return await contactInbox(request, url, env.BUCKET, canManage);
      if (url.pathname === "/api/media") return await mediaLibrary(request, url, env.MEDIA, canManage);
      if (url.pathname === "/api/settings") return await settingsRoute(request, env, canManage, url.origin);
      if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
      if (url.pathname.startsWith(mediaRoute)) return await serveMedia(request, url.pathname, env.MEDIA, ctx);
      if (Object.hasOwn(files, url.pathname)) {
        const [body, type] = files[url.pathname];
        return new Response(request.method === "HEAD" ? null : body, {
          headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" },
        });
      }
      const path = url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "");
      if (!publicPaths.has(path) && path !== "/site-logo.webp") {
        return new Response("Sayfa bulunamadı.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      if (path === "/yonetim" && !canManage) return adminRequired(env);
      const { settings } = await loadSettings(env.BUCKET);
      if (url.pathname === "/site-logo.webp") {
        if (!settings.logo) return new Response(null, { status: 404 });
        if (mediaNameFromPath(settings.logo)) return Response.redirect(new URL(settings.logo, url), 302);
        return new Response(request.method === "HEAD" ? null : decodeBase64(settings.logo.slice(imagePrefix.length)), {
          headers: { "Content-Type": "image/webp", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
        });
      }
      return new Response(request.method === "HEAD" ? null : handlePage(path, settings, canManage, url.searchParams.get("durum")), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
      });
    } catch (error) {
      console.error("SemtaComTr request failed", url.pathname, error);
      return url.pathname.startsWith("/api/")
        ? json({ error: "Ayarlar şu anda kaydedilemiyor veya yüklenemiyor." }, 503)
        : new Response("Sayfa şu anda yüklenemiyor.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  },
};
