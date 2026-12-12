const carousel = document.querySelector(".home-page .hero");
const controls = carousel?.querySelector(".slideshow-controls");

if (controls) {
  const slides = [...carousel.querySelectorAll("[data-slide]")];
  const dots = [...controls.querySelectorAll("[data-slide-to]")];
  const playback = controls.querySelector("[data-slide-play]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const interval = Number(carousel.dataset.slideInterval) || 7000;
  const effect = carousel.dataset.slideEffect;
  const duration = Number(carousel.dataset.slideDuration) || 520;
  const frames = {
    fade: [{ opacity: 0 }, { opacity: 1 }],
    slide: [{ opacity: 0.4, transform: "translateX(12%)" }, { opacity: 1, transform: "translateX(0)" }],
    zoom: [{ opacity: 0, transform: "scale(1.06)" }, { opacity: 1, transform: "scale(1)" }],
  };
  let animation;
  let current = 0;
  let playing = !motion.matches;
  let interacting = false;
  let timer;

  function display(index, announce) {
    const next = (index + slides.length) % slides.length;
    if (next === current) return;
    animation?.cancel();
    const previous = slides[current];
    current = next;
    const active = slides[current];
    const keyframes = !motion.matches && Object.hasOwn(frames, effect) ? frames[effect] : null;
    slides.forEach((slide) => {
      slide.hidden = slide !== active && (!keyframes || slide !== previous);
      slide.classList.toggle("slide-behind", slide !== active);
      if (slide === active) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
    });
    if (keyframes) {
      animation = active.animate(keyframes, { duration, easing: "ease-out" });
      animation.onfinish = () => { previous.hidden = true; };
    }
    dots.forEach((dot, position) => {
      if (current === position) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (announce) {
      carousel.querySelector("[data-slide-status]").textContent = dots[current].getAttribute("aria-label");
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || interacting || document.hidden) return;
    timer = setTimeout(() => {
      display(current + 1, false);
      schedule();
    }, interval);
  }

  function setPlayback(enabled) {
    playing = enabled;
    playback.textContent = playing ? "Ⅱ" : "▶";
    playback.setAttribute("aria-label", playing ? "Slayt gösterisini duraklat" : "Slayt gösterisini başlat");
    playback.setAttribute("aria-pressed", String(!playing));
    schedule();
  }

  function navigate(index) {
    display(index, true);
    schedule();
  }

  controls.querySelector("[data-slide-prev]").addEventListener("click", () => navigate(current - 1));
  controls.querySelector("[data-slide-next]").addEventListener("click", () => navigate(current + 1));
  dots.forEach((dot, index) => dot.addEventListener("click", () => navigate(index)));
  playback.addEventListener("click", () => setPlayback(!playing));
  controls.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    navigate(current + (event.key === "ArrowLeft" ? -1 : 1));
    dots[current].focus();
  });
  function pauseWhileInteracting() {
    interacting = carousel.matches(":hover") || carousel.contains(document.activeElement);
    schedule();
  }
  carousel.addEventListener("pointerenter", pauseWhileInteracting);
  carousel.addEventListener("pointerleave", pauseWhileInteracting);
  carousel.addEventListener("focusin", pauseWhileInteracting);
  carousel.addEventListener("focusout", () => queueMicrotask(pauseWhileInteracting));
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", () => { if (motion.matches) setPlayback(false); });
  setPlayback(playing);
}

for (const toggle of document.querySelectorAll("[data-rollover]")) {
  toggle.addEventListener("click", () => {
    const selected = toggle.getAttribute("aria-pressed") !== "true";
    toggle.setAttribute("aria-pressed", String(selected));
    toggle.querySelector("span").textContent = selected ? "İlk görsel" : "İkinci görsel";
  });
}
