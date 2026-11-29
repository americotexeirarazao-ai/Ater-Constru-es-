// Email opcional para alternativa mailto quando o Supabase ainda não estiver configurado.
const CONTACT_EMAIL = "";

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector("#main-nav");
if (menuButton && nav) {
  menuButton.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Abrir menu");
  }));
}
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const form = document.querySelector("#contact-form");
const hint = document.querySelector("#form-hint");
const supabaseReady = window.supabase && window.ATER_SUPABASE_URL && window.ATER_SUPABASE_ANON_KEY &&
  !window.ATER_SUPABASE_URL.includes("COLOQUE_AQUI") && !window.ATER_SUPABASE_ANON_KEY.includes("COLOQUE_AQUI");
const db = supabaseReady ? window.supabase.createClient(window.ATER_SUPABASE_URL, window.ATER_SUPABASE_ANON_KEY) : null;

if (form && hint) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(form);
    const record = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      service: String(data.get("service") || "Outro"),
      message: String(data.get("message") || "").trim()
    };
    if (db) {
      const submit = form.querySelector('button[type="submit"]');
      if (submit) { submit.disabled = true; submit.textContent = "A enviar…"; }
      hint.textContent = "A enviar o seu pedido em segurança…";
      let error;\n      try { ({ error } = await db.from("inquiries").insert(record)); } catch (requestError) { error = requestError; }
      if (submit) { submit.disabled = false; submit.innerHTML = 'Preparar pedido <span>↗</span>'; }
      if (error) {
        hint.textContent = "Não foi possível enviar agora. Tente novamente mais tarde ou contacte-nos por telefone.";
        return;
      }
      form.reset();
      hint.textContent = "Pedido enviado. Obrigado pelo contacto! A ATER irá analisar o seu pedido e poderá encaminhá-lo para profissionais independentes.";
      return;
    }
    if (CONTACT_EMAIL) {
      const subject = encodeURIComponent("Pedido de orçamento — Ater Construções");
      const body = encodeURIComponent(`Nome: ${record.name}\nEmail: ${record.email}\nTipo de projeto: ${record.service}\n\nProjeto:\n${record.message}`);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      return;
    }
    hint.textContent = "O formulário ainda não está ligado. Configure o Supabase em supabase-config.js para receber pedidos diretamente no painel.";
  });
}

if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("reveal-ready");
  document.querySelectorAll(".section-heading, .intro-grid, .service-card, .about-copy, .project-card, .step, .contact-form").forEach(element => element.classList.add("reveal"));
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
}

let installPrompt = null;
const installButton = document.querySelector("#install-app");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); installPrompt = event;
  if (installButton) installButton.hidden = false;
});
installButton?.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt(); await installPrompt.userChoice;
  installPrompt = null; installButton.hidden = true;
});
window.addEventListener("appinstalled", () => { if (installButton) installButton.hidden = true; });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker:", error)));
}


// Filtros interativos do portefólio.
const filterButtons = document.querySelectorAll(".filter-chip");
const projectCards = document.querySelectorAll(".project-card[data-category]");
filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter || "all";
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    projectCards.forEach(card => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
});

// O cabeçalho ganha contraste quando o visitante começa a percorrer a página.
const siteHeader = document.querySelector(".site-header");
const updateHeader = () => {
  if (siteHeader) siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
};
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });
