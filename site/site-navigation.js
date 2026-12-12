const menus = [...document.querySelectorAll(".site-submenu")];
for (const menu of menus) {
  menu.addEventListener("toggle", () => {
    if (!menu.open) return;
    for (const other of menus) if (other !== menu) other.open = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
}
document.addEventListener("click", (event) => {
  for (const menu of menus) if (!menu.contains(event.target)) menu.open = false;
});
const mapContainer = document.querySelector("[data-map-address]");
if (mapContainer) {
  const button = mapContainer.querySelector("button");
  button.hidden = false;
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.title = "Semta merkez ofis haritası";
    frame.src = "https://maps.google.com/maps?q=" + encodeURIComponent(mapContainer.dataset.mapAddress) + "&output=embed";
    frame.referrerPolicy = "no-referrer";
    button.replaceWith(frame);
  });
}
