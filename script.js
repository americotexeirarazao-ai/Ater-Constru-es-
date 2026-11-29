// Configure o endereço de email da empresa para ativar o formulário.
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

document.querySelector("#year").textContent = new Date().getFullYear();

const form = document.querySelector("#contact-form");
const hint = document.querySelector("#form-hint");
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!CONTACT_EMAIL) {
    hint.textContent = "Para ativar o envio, abra script.js e indique o email oficial da Ater Construções em CONTACT_EMAIL.";
    hint.classList.add("form-warning");
    return;
  }
  const data = new FormData(form);
  const subject = encodeURIComponent("Pedido de orçamento — Ater Construções");
  const body = encodeURIComponent(
    `Nome: ${data.get("name")}\nEmail: ${data.get("email")}\nTipo de projeto: ${data.get("service")}\n\nProjeto:\n${data.get("message")}`
  );
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
});
