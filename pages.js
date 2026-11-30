(() => {
  const search=document.querySelector("#professional-search");
  const filters=[...document.querySelectorAll("[data-professional-filter]")];
  const list=document.querySelector("#public-professionals-list");
  let active="all";
  const apply=()=>{
    if(!list)return;
    const q=(search?.value||"").trim().toLocaleLowerCase("pt");
    list.querySelectorAll(".professional-public-card").forEach(card=>{
      const text=card.textContent.toLocaleLowerCase("pt");
      const specialty=card.querySelector(".professional-specialty")?.textContent||"";
      card.hidden=!(text.includes(q)&&(active==="all"||specialty.toLocaleLowerCase("pt").includes(active.toLocaleLowerCase("pt"))));
    });
  };
  search?.addEventListener("input",apply);
  filters.forEach(button=>button.addEventListener("click",()=>{
    active=button.dataset.professionalFilter||"all";
    filters.forEach(item=>{const selected=item===button;item.classList.toggle("is-active",selected);item.setAttribute("aria-pressed",String(selected));});
    apply();
  }));
  if(list&&"MutationObserver"in window)new MutationObserver(apply).observe(list,{childList:true,subtree:true});
  const params=new URLSearchParams(location.search),service=params.get("servico"),serviceField=document.querySelector("#service");
  if(service&&serviceField){const option=[...serviceField.options].find(item=>item.textContent.trim().toLocaleLowerCase("pt")===service.toLocaleLowerCase("pt"));if(option)serviceField.value=option.value||option.textContent;}
})();