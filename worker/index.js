const settingsKey = "semtacomtr/settings-v1.json";
const maxBodyBytes = 3_000_000;
const defaultLogo = '<span class="mark" aria-hidden="true"></span><span class="brand-name">SEMTA<small>ELEKTRİK İNŞAAT</small></span>';
const sectionFields = assets.sectionGroups.flatMap((group) => group.fields);
const sectionDefaults = Object.fromEntries(sectionFields.map(({ key, value }) => [key, value]));
const defaultSettings = { version: 1, logo: null, references: assets.defaults, sections: sectionDefaults };
const imagePrefix = "data:image/webp;base64,";
const files = {
  "/styles.css": [assets.css, "text/css; charset=utf-8"],
  "/admin.js": [assets.client, "text/javascript; charset=utf-8"],
  "/styles-v3.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v5.css": [assets.css, "text/css; charset=utf-8"],
  "/styles-v6.css": [assets.css, "text/css; charset=utf-8"],
  "/admin-v3.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v4.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v5.js": [assets.client, "text/javascript; charset=utf-8"],
  "/admin-v6.js": [assets.client, "text/javascript; charset=utf-8"],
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
  const image = project.imageUrl
    ? `<img class="project-image" src="${escapeHtml(project.imageUrl)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
    : "";
  const content = `<p class="project-type">${escapeHtml(project.category)}</p>
    <h2>${title}</h2>
    <p class="project-description">${escapeHtml(project.description)}</p>`;
  const link = project.url
    ? `<a class="text-link" href="${escapeHtml(project.url)}" aria-label="${title} proje yazısını okuyun">Proje yazısını okuyun</a>`
    : "";
  if (featured) {
    const fallback = !image && project.title === assets.defaults[0].title ? " project-feature-default" : "";
    return `<article class="project-feature${fallback}">${image}<div class="project-copy">${content}${link}</div></article>`;
  }
  return `<article class="${image ? "project-with-image" : ""}">${image}<div class="project-copy">${content}${link}</div></article>`;
}

function renderProjects(references) {
  const [first, ...rest] = references;
  if (!first) return "<p>Henüz referans eklenmedi.</p>";
  return renderProject(first, true) +
    (rest.length ? `<div class="project-list">${rest.map((project) => renderProject(project, false)).join("")}</div>` : "");
}

function sectionThumbnail(area) {
  const bands = area === "references"
    ? ["header", "reference-hero", "references", "footer"]
    : ["header", "hero", "expertise", "about", "contact", "footer"];
  return `<span class="admin-thumbnail" aria-hidden="true">${bands.map((band) =>
    `<span class="admin-thumbnail-band thumbnail-${band}${band === area ? " thumbnail-active" : ""}"></span>`,
  ).join("")}</span>`;
}

function renderSectionFields() {
  return assets.sectionGroups.map(({ title, area, fields }, index) => {
    const controls = fields.map(({ key, label, type, max, optional }) => {
      if (type === "checkbox") {
        return `<label class="admin-toggle"><input data-section="${key}" type="checkbox"> ${escapeHtml(label)}</label>`;
      }
      const attributes = `data-section="${key}" maxlength="${max}"${optional ? "" : " required"}`;
      return `<label>${escapeHtml(label)}${type === "textarea"
        ? `<textarea ${attributes} rows="3"></textarea>`
        : `<input ${attributes} type="${type ?? "text"}">`}</label>`;
    }).join("");
    return `<details class="admin-section"${index === 0 ? " open" : ""}><summary>${sectionThumbnail(area)}<span>${escapeHtml(title)}</span></summary><fieldset aria-label="${escapeHtml(title)}">${controls}</fieldset></details>`;
  }).join("");
}

function handlePage(path, settings, canManage) {
  const isReferences = path === "/referanslar" || path === "/referanslar/";
  const header = render(assets.header, {
    LOGO: settings.logo
      ? '<img class="custom-logo" src="/site-logo.webp" alt="" width="240" height="72">'
      : defaultLogo,
    REFERENCES_CURRENT: isReferences ? 'aria-current="page"' : "",
  });
  const { sections } = settings;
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
  return render(isReferences ? assets.references : assets.home, {
    ...copy,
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
  });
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
  return { revision: object.etag, settings: { ...saved, sections: { ...sectionDefaults, ...saved.sections } } };
}

function validateLogo(logo) {
  if (logo === null) return null;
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

function validateSections(input, fallback) {
  if (input === undefined) return fallback;
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Site metinlerinin biçimi geçersiz.");
  const sections = Object.fromEntries(sectionFields.map(({ key, optional, label, max, type }) => {
    const value = Object.hasOwn(input, key) ? input[key] : fallback[key];
    if (type === "checkbox") {
      if (typeof value !== "boolean") throw new Error(`${label} alanı açık veya kapalı olmalıdır.`);
      return [key, value];
    }
    if (optional && typeof value === "string" && !value.trim()) return [key, ""];
    const text = textField(value, max, label);
    if (type === "url") return [key, validateUrl(text, label)];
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
  if (!input || input.version !== 1 || !Array.isArray(input.references) || input.references.length > 100) {
    throw new Error("Sürüm 1 biçiminde ve en fazla 100 referans içeren bir JSON dosyası kullanın.");
  }
  const references = input.references.map((project, index) => {
    if (!project || typeof project !== "object") throw new Error("Referans biçimi geçersiz.");
    const label = `${index + 1}. referans`;
    return {
      title: textField(project.title, 100, `${label} başlığı`),
      category: textField(project.category, 55, `${label} kategorisi`),
      description: textField(project.description, 2000, `${label} açıklaması`),
      url: validateUrl(project.url ?? "", `${label} proje bağlantısı`),
      imageUrl: validateUrl(project.imageUrl ?? "", `${label} görsel URL’si`),
      textUrl: validateUrl(project.textUrl ?? "", `${label} metin URL’si`),
    };
  });
  return { version: 1, logo: validateLogo(input.logo), references, sections: validateSections(input.sections, currentSections) };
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      const canManage = await ownerIsSignedIn(request, env);
      if (url.pathname === "/api/settings") return await settingsRoute(request, env, canManage, url.origin);
      if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
      if (Object.hasOwn(files, url.pathname)) {
        const [body, type] = files[url.pathname];
        return new Response(request.method === "HEAD" ? null : body, {
          headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" },
        });
      }
      if (!["/", "/referanslar", "/referanslar/", "/yonetim", "/site-logo.webp"].includes(url.pathname)) {
        return new Response("Sayfa bulunamadı.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      if (url.pathname === "/yonetim" && !canManage) return adminRequired(env);
      const { settings } = await loadSettings(env.BUCKET);
      if (url.pathname === "/site-logo.webp") {
        if (!settings.logo) return new Response(null, { status: 404 });
        return new Response(request.method === "HEAD" ? null : decodeBase64(settings.logo.slice(imagePrefix.length)), {
          headers: { "Content-Type": "image/webp", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
        });
      }
      return new Response(request.method === "HEAD" ? null : handlePage(url.pathname, settings, canManage), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
      });
    } catch (error) {
      console.error("SemtaComTr request failed", url.pathname, error);
      return url.pathname === "/api/settings"
        ? json({ error: "Ayarlar şu anda kaydedilemiyor veya yüklenemiyor." }, 503)
        : new Response("Sayfa şu anda yüklenemiyor.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  },
};
