// Email oficial a configurar antes de ativar os pedidos por email.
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
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Abrir menu");
  }));
}

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const form = document.querySelector("#contact-form");
const hint = document.querySelector("#form-hint");
if (form && hint) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!CONTACT_EMAIL) {
      hint.textContent = "O formulário ainda precisa do email oficial da Ater Construções para receber pedidos.";
      hint.classList.add("form-warning");
      return;
    }
    const data = new FormData(form);
    const subject = encodeURIComponent("Pedido de orçamento — Ater Construções");
    const body = encodeURIComponent(`Nome: ${data.get("name")}\nEmail: ${data.get("email")}\nTipo de projeto: ${data.get("service")}\n\nProjeto:\n${data.get("message")}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  });
}

// Animações de entrada discretas, respeitando a preferência por movimento reduzido.
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("reveal-ready");
  document.querySelectorAll(".section-heading, .intro-grid, .service-card, .about-copy, .project-card, .step, .contact-form").forEach(element => {
    element.classList.add("reveal");
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
}

// Instalação PWA: Chrome/Edge mostram o botão quando a instalação está disponível.
let installPrompt = null;
const installButton = document.querySelector("#install-app");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  if (installButton) installButton.hidden = false;
});
installButton?.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
window.addEventListener("appinstalled", () => {
  if (installButton) installButton.hidden = true;
});

// No iPhone/iPad a instalação é feita pelo menu Partilhar > Adicionar ao ecrã principal.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(error => {
    console.warn("Não foi possível registar o modo offline:", error);
  }));
}
