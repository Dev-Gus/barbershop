// Navbar and cancelable mobile menu transitions.
const navbar = document.getElementById("navbar");
const updateNavbar = () => navbar.classList.toggle("navbar-scrolled", window.scrollY > 40);
window.addEventListener("scroll", updateNavbar, { passive: true });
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

// Booking request: no provider traffic before interaction; no stored customer data.
(() => {
  const form = document.getElementById("booking-form");
  if (!form) return;
  const fields = [...form.querySelectorAll("[data-booking-field]")];
  const fieldset = document.getElementById("booking-fields");
  const day = document.getElementById("booking-day");
  const button = document.getElementById("booking-submit");
  const status = document.getElementById("booking-status");
  const fallback = document.getElementById("booking-fallback");
  const captcha = document.getElementById("booking-captcha");
  const retry = document.getElementById("booking-captcha-retry");
  const success = document.getElementById("booking-success");
  const continuation = document.getElementById("booking-continue");
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let sending = false, completed = false, widgetId, token = "", captchaScript, captchaTimer;
  let renderingCaptcha = false;
  function showStatus(message, error = false) {
    status.textContent = message;
    fallback.hidden = !error;
  }
  function configured() {
    return uuid.test(form.elements.namedItem("access_key").value.trim()) && uuid.test(captcha.dataset.sitekey?.trim() || "");
  }
  function configurationMessage() {
    showStatus("Las solicitudes por formulario todavía no están habilitadas. Escribinos por WhatsApp.", true);
  }
  // Use the barber's calendar day, including for visitors in other time zones.
  function today() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Montevideo", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date());
    const part = type => parts.find(value => value.type === type).value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  }
  function validate(field) {
    const value = field.value.trim();
    let error = "";
    day.min = today();
    if (field.required && !value) error = "Completá este campo.";
    else if (field.maxLength > 0 && value.length > field.maxLength) error = "El texto es demasiado largo.";
    else if (field.name === "phone" && (!/^[+\d\s().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, "")))) {
      error = "Ingresá un teléfono de 7 a 15 dígitos, con código de país si corresponde.";
    } else if (field === day && value) {
      const parsed = new Date(`${value}T12:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value || value < day.min) {
        error = "Elegí una fecha válida desde hoy, según la hora de Uruguay.";
      }
    } else if (field instanceof HTMLSelectElement && ![...field.options].some(option => option.value === value && value)) {
      error = "Elegí una de las opciones.";
    }
    if (!error && !field.validity.valid) error = "Revisá este campo.";
    const feedback = document.getElementById(`${field.id}-error`);
    feedback.textContent = error;
    feedback.hidden = !error;
    if (error) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    return !error;
  }
  function captchaFailure(script = captchaScript) {
    // A removed script may still finish or fail after a retry has started.
    if (script !== captchaScript || widgetId !== undefined) return;
    clearTimeout(captchaTimer);
    captchaScript?.remove();
    captchaScript = undefined;
    token = "";
    retry.hidden = false;
    showStatus("No se pudo cargar la verificación. Volvé a intentarlo o escribinos por WhatsApp.", true);
  }
  function renderCaptcha() {
    if (widgetId !== undefined || renderingCaptcha || completed) return;
    renderingCaptcha = true;
    try {
      widgetId = window.hcaptcha.render(captcha, {
        sitekey: captcha.dataset.sitekey.trim(), hl: "es", size: "compact", theme: "dark",
        callback: value => { token = value; showStatus(""); },
        "expired-callback": () => { token = ""; showStatus("La verificación venció. Completala de nuevo.", true); },
        "error-callback": () => { token = ""; showStatus("No se pudo verificar. Intentá de nuevo o escribinos por WhatsApp.", true); },
      });
      retry.hidden = true;
    } catch { captchaFailure(); }
    finally { renderingCaptcha = false; }
  }
  window.bookingCaptchaReady = () => {
    if (typeof window.hcaptcha?.render !== "function") return;
    clearTimeout(captchaTimer);
    captchaScript = undefined;
    renderCaptcha();
  };
  function loadCaptcha() {
    if (completed || sending) return;
    if (!configured()) { configurationMessage(); return; }
    captcha.hidden = false;
    if (widgetId !== undefined || captchaScript) return;
    if (window.hcaptcha) { renderCaptcha(); return; }
    retry.hidden = true;
    captchaScript = document.createElement("script");
    captchaScript.src = "https://js.hcaptcha.com/1/api.js?onload=bookingCaptchaReady&render=explicit&recaptchacompat=off";
    captchaScript.async = true;
    captchaScript.defer = true;
    const script = captchaScript;
    captchaScript.addEventListener("error", () => captchaFailure(script), { once: true });
    captchaTimer = setTimeout(() => captchaFailure(script), 15000);
    document.body.append(captchaScript);
  }
  fields.forEach(field => {
    for (const event of ["input", "change"]) field.addEventListener(event, () => {
      if (field.hasAttribute("aria-invalid")) validate(field);
    });
  });
  form.addEventListener("focusin", loadCaptcha);
  form.addEventListener("pointerdown", loadCaptcha);
  retry.addEventListener("click", loadCaptcha);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || completed) return;
    if (form.elements.namedItem("botcheck").checked) {
      showStatus("No se pudo enviar la solicitud. Escribinos por WhatsApp.", true); return;
    }
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) {
      invalid[0].focus();
      showStatus("Revisá los campos marcados antes de enviar.", true); return;
    }
    if (!configured()) { configurationMessage(); return; }
    loadCaptcha();
    if (!token) { showStatus("Completá la verificación antes de enviar.", true); return; }
    const data = new FormData(form);
    fields.forEach(field => data.set(field.name, field.value.trim()));
    data.set("access_key", String(data.get("access_key")).trim());
    data.set("h-captcha-response", token);
    // Snapshot before disabling controls: the same details go to email and WhatsApp.
    const [year, month, date] = String(data.get("day")).split("-");
    const summary = [
      "Hola Maykol, envié una solicitud de turno. ¿Me confirmás disponibilidad y horario?",
      `Nombre: ${data.get("name")}`, `Teléfono: ${data.get("phone")}`,
      `Servicio: ${data.get("service")}`, `Día preferido: ${date}/${month}/${year}`,
      `Franja preferida: ${data.get("time")}`,
      ...(data.get("message") ? [`Mensaje: ${data.get("message")}`] : []),
    ].join("\n");
    data.set("request_summary", summary);
    sending = true;
    fieldset.disabled = true;
    button.textContent = "Enviando…";
    form.setAttribute("aria-busy", "true");
    showStatus("Enviando tu solicitud…");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { Accept: "application/json" }, body: data, signal: controller.signal,
      });
      const result = await response.json();
      if (!response.ok || result?.success !== true) throw new Error("Request not confirmed");
      completed = true;
      // Preserve the exact contact already used throughout this page.
      const url = new URL(continuation.href);
      url.searchParams.set("text", summary);
      continuation.href = url.href;
      form.reset();
      form.hidden = true;
      success.hidden = false;
      showStatus("");
      success.querySelector("h3").focus();
    } catch {
      showStatus("No pudimos confirmar el envío. Tus datos siguen en el formulario. Antes de reintentar, podés consultar por WhatsApp.", true);
    } finally {
      clearTimeout(timeout);
      token = "";
      if (widgetId !== undefined) {
        // Keep ownership even if reset throws: another render would duplicate it.
        try { window.hcaptcha.reset(widgetId); } catch { /* Allow a later reset retry. */ }
      }
      const responseField = form.querySelector('[name="h-captcha-response"]');
      if (responseField) responseField.value = "";
      sending = false;
      fieldset.disabled = completed;
      button.textContent = "Enviar solicitud";
      form.removeAttribute("aria-busy");
    }
  });
  day.min = today();
  fieldset.disabled = false;
  if (!configured()) configurationMessage();
})();
