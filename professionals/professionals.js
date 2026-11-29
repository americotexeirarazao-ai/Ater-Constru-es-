(() => {
  const form=document.querySelector("#professional-form");
  const message=document.querySelector("#register-message");
  const ready=window.supabase&&window.ATER_SUPABASE_URL&&window.ATER_SUPABASE_ANON_KEY&&!window.ATER_SUPABASE_URL.includes("COLOQUE_AQUI")&&!window.ATER_SUPABASE_ANON_KEY.includes("COLOQUE_AQUI");
  const db=ready?window.supabase.createClient(window.ATER_SUPABASE_URL,window.ATER_SUPABASE_ANON_KEY):null;
  const requiredFields=[...form.querySelectorAll("[required]")];
  const progressBar=document.querySelector("#professional-progress-bar");
  const progressLabel=document.querySelector("#professional-progress-label");
  const updateProgress=()=>{
    const complete=requiredFields.filter(field=>field.type==="checkbox"?field.checked:field.value.trim()!=="").length;
    const percent=Math.round(complete/requiredFields.length*100);
    if(progressBar)progressBar.style.width=percent+"%";
    if(progressLabel)progressLabel.textContent=percent+"% concluído";
  };
  form?.addEventListener("input",updateProgress);
  form?.addEventListener("change",updateProgress);
  const description=form?.querySelector("#description");
  const descriptionCount=document.querySelector("#description-count");
  description?.addEventListener("input",()=>{if(descriptionCount)descriptionCount.textContent=description.value.length;});
  updateProgress();
  form?.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!form.reportValidity()){message.classList.add("error");message.textContent="Verifique os campos assinalados e complete a informação obrigatória.";return;}
    if(!db){message.classList.add("error");message.textContent="O formulário ainda não está activo. O administrador precisa de executar a migração professionals.sql no Supabase.";return;}
    const data=new FormData(form);
    const record={
      full_name:String(data.get("full_name")||"").trim(),
      phone:String(data.get("phone")||"").trim(),
      specialty:String(data.get("specialty")||""),
      years_experience:String(data.get("years_experience")||""),
      description:String(data.get("description")||"").trim(),
      zone:String(data.get("zone")||""),
      neighborhood:String(data.get("neighborhood")||"").trim(),
      availability:String(data.get("availability")||""),
      work_mode:String(data.get("work_mode")||""),
      photos_status:String(data.get("photos_status")||"Não indicou"),
      consent_data:data.get("consent_data")==="on",
      consent_contact_public:data.get("consent_contact_public")==="true",
      status:"pending"
    };
    const button=form.querySelector('button[type="submit"]');
    button.disabled=true;button.textContent="A enviar inscrição…";message.classList.remove("error");message.textContent="A guardar a sua inscrição em segurança…";
    try{
      const {error}=await db.from("professionals").insert(record);
      if(error)throw error;
      form.reset();updateProgress();if(descriptionCount)descriptionCount.textContent="0";message.textContent="Inscrição recebida com sucesso. Ficou pendente de análise. A ATER poderá entrar em contacto através do número indicado. Obrigado!";
    }catch(error){
      console.error("Professional registration:",error);
      message.classList.add("error");
      message.textContent="Não foi possível guardar a inscrição. Confirme se a migração SQL foi executada e tente novamente mais tarde.";
    }finally{button.disabled=false;button.innerHTML='Enviar inscrição gratuita <span>↗</span>';}
  });
})();