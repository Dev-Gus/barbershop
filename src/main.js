// Navbar and cancelable mobile menu transitions.
const navbar = document.getElementById("navbar");
const updateNavbar = () => navbar.classList.toggle("navbar-scrolled", window.scrollY > 40);
window.addEventListener("scroll", updateNavbar, { passive: true });
updateNavbar();
const btn = document.getElementById("menu-btn");
const menu = document.getElementById("mobile-menu");
const bar1 = document.getElementById("bar1");
const bar2 = document.getElementById("bar2");
const bar3 = document.getElementById("bar3");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let menuOpen = false;
let menuFrame, menuTimer, menuClose;
function setMenu(isOpen, immediate = false) {
  menuOpen = isOpen;
  cancelAnimationFrame(menuFrame);
  clearTimeout(menuTimer);
  menuClose?.abort();
  btn.setAttribute("aria-expanded", String(isOpen));
  btn.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  menu.inert = !isOpen;
  bar1.style.transform = isOpen ? "translateY(6px) rotate(45deg)" : "";
  bar2.style.opacity = isOpen ? "0" : "1";
  bar3.style.transform = isOpen ? "translateY(-6px) rotate(-45deg) scaleX(1.5)" : "";
  if (isOpen) {
    menu.style.display = "flex";
    menu.getBoundingClientRect(); // Commit the closed state before transitioning.
    menuFrame = requestAnimationFrame(() => menu.classList.add("is-open"));
  } else {
    menu.classList.remove("is-open");
    const finish = () => {
      if (!menuOpen) menu.style.display = "none";
      clearTimeout(menuTimer);
      menuClose?.abort();
    };
    if (immediate || reducedMotion.matches) { finish(); return; }
    menuClose = new AbortController();
    menu.addEventListener("transitionend", (event) => {
      if (event.target === menu) finish();
    }, { signal: menuClose.signal });
    menuTimer = setTimeout(finish, 350);
  }
}
btn.addEventListener("click", () => setMenu(!menuOpen));
menu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => { btn.focus({ preventScroll: true }); setMenu(false); });
});
menu.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { setMenu(false); btn.focus(); }
});
window.matchMedia("(min-width: 48rem)").addEventListener("change", (event) => {
  if (event.matches) setMenu(false, true);
});

// Gallery dialog: preserve image dimensions, descriptions, and controls.
(() => {
  const grid = document.getElementById("galeriaGrid");
  const lightbox = document.getElementById("lightbox");
  const content = document.getElementById("lightboxContent");
  const counter = document.getElementById("lightboxCounter");
  const close = document.getElementById("lightboxClose");
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  const controls = [close, prev, next];
  const items = [...grid.querySelectorAll(".galeria-item")];
  const background = [navbar, document.querySelector("main"), document.querySelector("footer")];
  let current = 0;
  let opener, cleanupTimer, savedOverflow, previousInert;
  function render(index) {
    current = (index + items.length) % items.length;
    const image = items[current].querySelector("img").cloneNode();
    image.removeAttribute("class");
    image.loading = "eager";
    content.replaceChildren(image);
    counter.textContent = (current + 1) + " / " + items.length;
  }
  function show(index, trigger) {
    clearTimeout(cleanupTimer);
    if (menuOpen) setMenu(false, true);
    opener = trigger;
    savedOverflow = document.body.style.overflow;
    previousInert = background.map((element) => element.inert);
    background.forEach((element) => { element.inert = true; });
    render(index);
    lightbox.inert = false;
    lightbox.setAttribute("aria-hidden", "false");
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
    close.focus({ preventScroll: true });
  }
  function hide() {
    if (!lightbox.classList.contains("is-open")) return;
    lightbox.classList.remove("is-open");
    background.forEach((element, index) => { element.inert = previousInert[index]; });
    document.body.style.overflow = savedOverflow;
    opener?.focus({ preventScroll: true });
    lightbox.inert = true;
    lightbox.setAttribute("aria-hidden", "true");
    cleanupTimer = setTimeout(() => content.replaceChildren(), reducedMotion.matches ? 0 : 300);
  }
  items.forEach((item, index) => item.addEventListener("click", () => show(index, item)));
  close.addEventListener("click", hide);
  prev.addEventListener("click", () => render(current - 1));
  next.addEventListener("click", () => render(current + 1));
  lightbox.addEventListener("click", (event) => { if (event.target === lightbox) hide(); });
  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (event.key === "Escape") { event.preventDefault(); hide(); }
    if (event.key === "ArrowLeft") { event.preventDefault(); render(current - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); render(current + 1); }
    if (event.key === "Tab") {
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
})();

// Initialize the unchanged map within 600px of its section.
(() => {
  const map = document.getElementById("location-map");
  const section = document.getElementById("ubicacion");
  const load = () => { map.src = map.dataset.src; delete map.dataset.src; };
  if (!("IntersectionObserver" in window)) { load(); return; }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) { load(); observer.disconnect(); }
  }, { rootMargin: "600px 0px" });
  observer.observe(section);
})();
