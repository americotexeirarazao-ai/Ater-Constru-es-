// Email opcional para alternativa mailto quando o Supabase ainda não estiver configurado.
const CONTACT_EMAIL = "";

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector("#main-nav");
if (menuButton && nav) {
  const setMenuOpen = (isOpen, returnFocus = false) => {
    nav.classList.toggle("open", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("nav-menu-open", isOpen);
    if (returnFocus) menuButton.focus();
  };
  menuButton.addEventListener("click", () => {
    setMenuOpen(!nav.classList.contains("open"));
  });
  nav.querySelectorAll("a, button").forEach(link => link.addEventListener("click", () => {
    setMenuOpen(false);
  }));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setMenuOpen(false, true);
    }
  });
  document.addEventListener("click", event => {
    if (nav.classList.contains("open") && !nav.contains(event.target) && !menuButton.contains(event.target)) {
      setMenuOpen(false);
    }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 640 && nav.classList.contains("open")) setMenuOpen(false);
  });
}
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const form = document.querySelector("#contact-form");
const hint = document.querySelector("#form-hint");
const supabaseReady = window.supabase && window.ATER_SUPABASE_URL && window.ATER_SUPABASE_ANON_KEY &&
  !window.ATER_SUPABASE_URL.includes("COLOQUE_AQUI") && !window.ATER_SUPABASE_ANON_KEY.includes("COLOQUE_AQUI");
const db = supabaseReady ? window.supabase.createClient(window.ATER_SUPABASE_URL, window.ATER_SUPABASE_ANON_KEY) : null;

if (form && hint) {
  // Pré-seleccionar o serviço quando o visitante chega de um cartão de serviços.
  const serviceSelect = form.querySelector("#service");
  if (serviceSelect) {
    const requestedService = new URLSearchParams(window.location.search).get("servico");
    const serviceAliases = {
      "Construção": "Construção de casas",
      "Remodelação": "Reconstrução e remodelação"
    };
    const serviceToSelect = serviceAliases[requestedService] || requestedService;
    if (serviceToSelect && [...serviceSelect.options].some(option => option.textContent.trim() === serviceToSelect)) {
      serviceSelect.value = serviceToSelect;
    }
  }
  const requiredContactFields=[...form.querySelectorAll("[required]")];
  const updateContactProgress=()=>{
    const done=requiredContactFields.filter(field=>field.type==="checkbox"?field.checked:field.value.trim()!=="").length;
    const percent=Math.round(done/requiredContactFields.length*100);
    const label=document.querySelector("#contact-progress-label"),bar=document.querySelector("#contact-progress-bar");
    if(label)label.textContent=percent+"%";
    if(bar)bar.style.width=percent+"%";
  };
  form.addEventListener("input",updateContactProgress);
  form.addEventListener("change",updateContactProgress);
  updateContactProgress();
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(form);
    const record = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      service: String(data.get("service") || "Outro"),
      location: String(data.get("location") || "").trim(),
      neighborhood: String(data.get("neighborhood") || "").trim(),
      budget_range: String(data.get("budget_range") || "").trim(),
      consent_contact: data.get("contact_consent") === "on",
      message: String(data.get("message") || "").trim()
    };
    if (db) {
      const submit = form.querySelector('button[type="submit"]');
      if (submit) { submit.disabled = true; submit.textContent = "A enviar…"; }
      hint.textContent = "A enviar o seu pedido em segurança…";
      let error;
      try { ({ error } = await db.from("inquiries").insert(record)); } catch (requestError) { error = requestError; }
      if (submit) { submit.disabled = false; submit.innerHTML = 'Enviar pedido gratuitamente <span>↗</span>'; }
      if (error) {
        hint.textContent = "Não foi possível enviar agora. Tente novamente mais tarde ou contacte-nos por telefone.";
        return;
      }
      form.reset();
      hint.textContent = "Pedido enviado. Obrigado pelo contacto! A ATER irá analisar o seu pedido e poderá encaminhá-lo para profissionais independentes.";
      return;
    }
    if (CONTACT_EMAIL) {
      const subject = encodeURIComponent("Pedido de orçamento — ATER Construção e Serviços");
      const body = encodeURIComponent(`Nome: ${record.name}\nTelefone: ${record.phone}\nEmail: ${record.email}\nServiço: ${record.service}\nLocalização: ${record.location} — ${record.neighborhood}\nOrçamento: ${record.budget_range}\n\nProjeto:\n${record.message}`);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      return;
    }
    hint.textContent = "O formulário ainda não está ligado. Configure o Supabase em supabase-config.js para receber pedidos diretamente no painel.";
  });
}

// Animação de entrada progressiva para secções e cartões, incluindo conteúdo carregado do Supabase.
let aterRevealObserver = null;
const aterRevealTargets = ".platform-section-head, .service-card, .professional-public-card, .public-project-card, .featured-project, .founder-mark-panel, .founder-profile-copy, .contact-form, .hero-trust";
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("reveal-ready");
  aterRevealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      aterRevealObserver.unobserve(entry.target);
    }
  }), { threshold: 0.1, rootMargin: "0px 0px -35px 0px" });
  const aterObserveReveals = root => {
    root.querySelectorAll(aterRevealTargets).forEach((element, index) => {
      if (element.classList.contains("reveal")) return;
      element.classList.add("reveal");
      element.style.setProperty("--reveal-delay", (index % 4) * 85 + "ms");
      aterRevealObserver.observe(element);
    });
  };
  aterObserveReveals(document);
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
const filterButtons = document.querySelectorAll(".project-filters .filter-chip");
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

// Directório público: a vista SQL só devolve profissionais aprovados com consentimento.
const publicProfessionalsList = document.querySelector("#public-professionals-list");
if (publicProfessionalsList) {
  if (!db) {
    publicProfessionalsList.textContent = "O directório estará disponível assim que a ligação estiver configurada.";
  } else {
    db.from("public_professionals")
      .select("id,code,full_name,phone,specialty,description,zone,neighborhood,years_experience,availability,work_mode,created_at,profile_photo_url,headline,skills,work_experience,education,languages,certifications,portfolio_url,linkedin_url")
      .order("created_at", { ascending: false })
      .then(async ({ data, error }) => {
        publicProfessionalsList.replaceChildren();
        if (error) {
          publicProfessionalsList.textContent = "Não foi possível carregar os profissionais neste momento.";
          console.warn("Directório público ATER:", error);
          return;
        }
        if (!data || !data.length) {
          publicProfessionalsList.textContent = "Ainda não existem profissionais aprovados com autorização de divulgação pública.";
          return;
        }
        const addText = (parent, tag, className, value) => {
          if (!value) return;
          const node = document.createElement(tag);
          if (className) node.className = className;
          node.textContent = value;
          parent.append(node);
        };
        const {data: ratings}=await db.from("public_professional_ratings").select("professional_id,review_count,average_rating").in("professional_id",data.map(person=>person.id));
        const ratingByProfessional=new Map((ratings||[]).map(item=>[item.professional_id,item]));
        data.forEach(person => {
          const card = document.createElement("article");
          card.className = "professional-public-card";
          card.dataset.specialty = person.specialty || "";
          card.dataset.search = [person.full_name,person.headline,person.specialty,person.zone,person.neighborhood,person.description,person.skills,person.work_experience,person.languages].filter(Boolean).join(" ").toLocaleLowerCase("pt");
          const identity = document.createElement("div");
          identity.className = "professional-card-identity";
          if (person.profile_photo_url && /^https:\/\//i.test(person.profile_photo_url)) {
            const photo = document.createElement("img");
            photo.className = "professional-card-photo";
            photo.src = person.profile_photo_url;
            photo.alt = "Fotografia de " + person.full_name;
            photo.loading = "lazy";
            photo.referrerPolicy = "no-referrer";
            identity.append(photo);
          }
          const heading = document.createElement("div");
          addText(heading, "h3", "", person.full_name);
          addText(heading, "p", "professional-specialty", person.headline || person.specialty);
          identity.append(heading);
          card.append(identity);
          if (person.headline) addText(card, "p", "professional-specialty", person.specialty);
          addText(card, "p", "", [person.zone, person.neighborhood, person.years_experience, person.availability].filter(Boolean).join(" · "));
          addText(card, "p", "", person.description || "Profissional inscrito na rede ATER.");
          const reputation=ratingByProfessional.get(person.id);
          if(reputation) addText(card, "p", "professional-card-rating", "★ "+reputation.average_rating+"/5 · "+reputation.review_count+" avaliação(ões) verificadas");
          const addCardSection=(title,value)=>{
            if(!value||!String(value).trim())return;
            addText(card,"h4","professional-card-section",title);
            addText(card,"p","",value);
          };
          addCardSection("Competências",person.skills);
          addCardSection("Experiência profissional",person.work_experience);
          addCardSection("Formação e certificações",[person.education,person.certifications].filter(Boolean).join(" · "));
          const extraMeta=[person.languages,person.work_mode].filter(Boolean).join(" · ");
          if(extraMeta)addText(card,"p","professional-card-meta",extraMeta);
          const links = document.createElement("div");
          links.className = "professional-card-links";
          [["Portefólio", person.portfolio_url], ["LinkedIn", person.linkedin_url]].forEach(([label, href]) => {
            if (!href || !/^https:\/\//i.test(href)) return;
            const link = document.createElement("a");
            link.href = href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = label + " ↗";
            links.append(link);
          });
          if (links.childNodes.length) card.append(links);
          const profileLink=document.createElement("a");
          profileLink.className="button button-secondary";
          profileLink.href="profissional.html?id="+encodeURIComponent(person.id);
          profileLink.textContent="Ver perfil completo ↗";
          card.append(profileLink);
          const whatsappNumber=String(person.phone||"").replace(/\D/g,"");
          if(whatsappNumber){
            const contact=document.createElement("a");
            contact.className="button button-primary";
            contact.href="https://wa.me/"+whatsappNumber;
            contact.target="_blank";
            contact.rel="noopener noreferrer";
            contact.textContent="Contactar por WhatsApp ↗";
            card.append(contact);
          }
          publicProfessionalsList.append(card);
          if (aterRevealObserver) {
            card.classList.add("reveal");
            card.style.setProperty("--reveal-delay", "0ms");
            aterRevealObserver.observe(card);
          }
        });
      });
  }
}


// Pesquisa e filtros do directório público de profissionais.
const professionalSearch=document.querySelector("#professional-search");
const professionalFilters=document.querySelector("#professional-filters");
if(publicProfessionalsList&&professionalFilters){
  let activeProfessionalFilter="all";
  const normalizeText=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt");
  const applyProfessionalFilters=()=>{
    const query=normalizeText(professionalSearch?.value||"").trim();
    const filter=normalizeText(activeProfessionalFilter);
    let visible=0;
    const allCards=publicProfessionalsList.querySelectorAll(".professional-public-card");
    allCards.forEach(card=>{
      const specialty=normalizeText(card.dataset.specialty);
      const searchable=normalizeText(card.dataset.search);
      const categoryTerms={
        "construcao civil":["construcao","pedreiro","alvenaria"],
        "montagem de tijoleiras":["tijoleira","azulejo","revestimento","pavimento"],
        "pintura":["pintura","pintor","acabamento"],
        "canalizacao":["canalizacao","canalizador","tubagem"],
        "electricidade":["electricidade","eletricidade","electricista","eletricista"],
        "reconstrucao":["reconstrucao","remodelacao","reabilitacao"],
        "limpeza":["limpeza","limpador"],
        "drenagem":["drenagem","dreno","esgoto","escoamento"],
        "planeamento":["planeamento","planejamento","projecto de construcao","projeto de construcao"]
      };
      const terms=categoryTerms[filter]||[filter];
      const categoryMatch=filter==="all"||terms.some(term=>specialty.includes(term)||searchable.includes(term));
      const searchMatch=!query||normalizeText(card.dataset.search).includes(query);
      card.hidden=!(categoryMatch&&searchMatch);
      if(!card.hidden)visible++;
    });
    let empty=publicProfessionalsList.querySelector(".directory-filter-empty");
    if(!empty){empty=document.createElement("p");empty.className="directory-status directory-filter-empty";empty.textContent="Não foram encontrados profissionais para estes filtros.";publicProfessionalsList.append(empty);}
    empty.hidden=visible>0||!allCards.length;
    const count=document.querySelector("#professional-results-count");
    if(count)count.textContent=allCards.length ? `${visible} de ${allCards.length} profissional(is)` : "Sem profissionais publicados";
  };
  professionalSearch?.addEventListener("input",applyProfessionalFilters);
  professionalFilters.querySelectorAll("[data-professional-filter]").forEach(button=>{
    button.addEventListener("click",()=>{
      activeProfessionalFilter=button.dataset.professionalFilter||"all";
      professionalFilters.querySelectorAll("[data-professional-filter]").forEach(item=>{
        const active=item===button;item.classList.toggle("is-active",active);item.setAttribute("aria-pressed",String(active));
      });
      applyProfessionalFilters();
    });
  });
  const directoryObserver=new MutationObserver(applyProfessionalFilters);
  directoryObserver.observe(publicProfessionalsList,{childList:true});
}

// Portefólio público: projectos publicados e respectivas galerias.
const publicProjects=document.querySelector("#public-projects-grid");
if(publicProjects&&db){
  db.from("projects").select("id,title,description,location,category,image_url,project_images(image_url,alt_text,sort_order)").eq("published",true).order("created_at",{ascending:false}).then(({data,error})=>{
    if(error){console.warn("Portefólio ATER:",error);return;}
    if(!data||!data.length){publicProjects.hidden=true;return;}
    publicProjects.replaceChildren();publicProjects.hidden=false;
    if(data.some(project=>project.title==="Revestimento e acabamento de casa de banho"))document.querySelector(".featured-project")?.setAttribute("hidden","");
    data.forEach(project=>{
      const card=document.createElement("article");card.className="public-project-card";
      const media=document.createElement("div");media.className="public-project-media";
      const images=[...(project.image_url?[{image_url:project.image_url,alt_text:project.title}]:[]),...(project.project_images||[]).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0))];
      images.slice(0,5).forEach(item=>{const img=document.createElement("img");img.src=item.image_url;img.alt=item.alt_text||project.title;img.loading="lazy";img.decoding="async";media.append(img);});
      const body=document.createElement("div");body.className="public-project-body";
      const category=document.createElement("p");category.className="project-kicker";category.textContent=project.category||"Projecto ATER";
      const title=document.createElement("h3");title.textContent=project.title;
      const description=document.createElement("p");description.textContent=project.description||"Trabalho realizado pela rede ATER.";
      const location=document.createElement("small");location.textContent=project.location||"Moçambique";
      body.append(category,title,description,location);card.append(media,body);publicProjects.append(card);
      if (aterRevealObserver) {
        card.classList.add("reveal");
        card.style.setProperty("--reveal-delay", (publicProjects.children.length % 4) * 85 + "ms");
        aterRevealObserver.observe(card);
      }
    });
  });
}

/* Ecrã de abertura: animação breve, sem bloquear a utilização da plataforma. */
const aterSplash = document.querySelector("#ater-splash");
if (aterSplash) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(() => {
    aterSplash.classList.add("is-leaving");
    window.setTimeout(() => aterSplash.remove(), 550);
  }, reducedMotion ? 250 : 1850);
}
