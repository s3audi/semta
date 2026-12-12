import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";

const dist = new URL("../dist/", import.meta.url);
const site = new URL("../site/", import.meta.url);
const files = [
  ["home", "index.html"],
  ["references", "references.html"],
  ["contentPage", "content-page.html"],
  ["services", "services.html"],
  ["about", "about.html"],
  ["contact", "contact.html"],
  ["legal", "legal.json", "json"],
  ["header", "header.html"],
  ["footer", "footer.html"],
  ["admin", "admin.html"],
  ["defaults", "references.json", "json"],
  ["sectionGroups", "sections.json", "json"],
  ["css", "styles.css"],
  ["client", "admin.js"],
  ["heroScript", "hero-slides.js"],
  ["shortcut", "admin-shortcut.js"],
  ["navigation", "site-navigation.js"],
  ["hero", "istanbul-finans-merkezi.webp", "base64"],
  ["favicon", "favicon.png", "base64"],
];
const [assets, worker] = await Promise.all([
  Promise.all(files.map(async ([key, name, format]) => {
    const content = await readFile(new URL(name, site), format === "base64" ? "base64" : "utf8");
    return [key, format === "json" ? JSON.parse(content) : content];
  })),
  readFile(new URL("../worker/index.js", import.meta.url), "utf8"),
]);

const mediaDirectory = new URL("media/", site);
const mediaNames = (await readdir(mediaDirectory)).filter((name) => name.endsWith(".webp")).sort();
const seededMedia = await Promise.all(mediaNames.map(async (name) => [
  name, await readFile(new URL(name, mediaDirectory), "base64"),
]));
assets.push(["seededMedia", Object.fromEntries(seededMedia)]);
await rm(dist, { recursive: true, force: true });
await mkdir(new URL("server/", dist), { recursive: true });
await writeFile(
  new URL("server/index.js", dist),
  `const assets = ${JSON.stringify(Object.fromEntries(assets))};\n${worker}`,
);
