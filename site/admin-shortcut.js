const adminLauncher = document.querySelector("#admin-open");

if (adminLauncher) {
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.metaKey) return;
    if (!event.ctrlKey || !event.altKey || !event.shiftKey) return;
    if (event.code !== "KeyE" && event.key.toLowerCase() !== "e") return;
    event.preventDefault();
    adminLauncher.click();
  });
}
