(() => {
  const form=document.querySelector("#professional-form"),message=document.querySelector("#register-message");
  const ready=window.supabase&&window.ATER_SUPABASE_URL&&window.ATER_SUPABASE_ANON_KEY&&!window.ATER_SUPABASE_URL.includes("COLOQUE_AQUI")&&!window.ATER_SUPABASE_ANON_KEY.includes("COLOQUE_AQUI");
  const db=ready?window.supabase.createClient(window.ATER_SUPABASE_URL,window.ATER_SUPABASE_ANON_KEY):null;
  const required=[...form.querySelectorAll("[required]")],bar=document.querySelector("#professional-progress-bar"),label=document.querySelector("#professional-progress-label");
  const progress=()=>{const n=required.filter(x=>x.type==="checkbox"?x.checked:x.value.trim()!=="").length,p=Math.round(n/required.length*100);bar.style.width=p+"%";label.textContent=p+"% concluído";};
  form.addEventListener("input",progress);form.addEventListener("change",progress);progress();
  const desc=form.querySelector("#description"),count=document.querySelector("#description-count");
  desc?.addEventListener("input",()=>count.textContent=desc.value.length);
  const photo=document.querySelector("#profile_photo"),preview=document.querySelector("#photo-preview"),photoImg=document.querySelector("#photo-preview-image");
  let photoUrl="";
  const photoUrlInput=document.querySelector("#profile_photo_url");
  const validatePhotoUrl=()=>{
    const value=photoUrlInput.value.trim();
    if(!value){photoUrlInput.setCustomValidity("");return true;}
    let valid=false;
    try{valid=new URL(value).protocol==="https:";}catch{}
    photoUrlInput.setCustomValidity(valid?"":"A fotografia deve usar um endereço HTTPS válido.");
    return valid;
  };
  photoUrlInput?.addEventListener("input",()=>{
    const value=photoUrlInput.value.trim();
    if(value){
      if(photo?.files?.length)photo.value="";
      validatePhotoUrl();
      photoUrl=value;
      photoImg.src=value;
      preview.hidden=false;
    }else{
      validatePhotoUrl();
      photoUrl="";
      preview.hidden=true;
      photoImg.removeAttribute("src");
    }
    message.classList.remove("error");
  });
  photo?.addEventListener("change",()=>{
    const file=photo.files[0];
    if(!file){photoUrl="";preview.hidden=true;photoImg.removeAttribute("src");return;}
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>3*1024*1024){
      photo.value="";
      photoUrl="";
      preview.hidden=true;
      photoImg.removeAttribute("src");
      message.textContent="A fotografia deve ser JPG, PNG ou WEBP até 3 MB.";
      message.classList.add("error");
      return;
    }
    if(photoUrlInput){photoUrlInput.value="";photoUrlInput.setCustomValidity("");}
    const reader=new FileReader();
    reader.onload=()=>{photoUrl=String(reader.result);photoImg.src=photoUrl;preview.hidden=false;};
    reader.onerror=()=>{photo.value="";photoUrl="";preview.hidden=true;message.textContent="Não foi possível ler a fotografia. Tente novamente.";message.classList.add("error");};
    reader.readAsDataURL(file);
    message.classList.remove("error");
  });
  const get=n=>String(new FormData(form).get(n)||"").trim();
  const escape=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeExternalLink=value=>{try{const url=new URL(value);return url.protocol==="https:"?url.href:"";}catch{return "";}};
  const makeCv=()=>{
    const rows=[["Especialidade",get("specialty")],["Experiência",get("years_experience")],["Zona",get("zone")+" "+get("neighborhood")],["Disponibilidade",get("availability")],["Modo de trabalho",get("work_mode")],["Idiomas",get("languages")],["Formação",get("education")],["Certificados",get("certifications")]];
    const links=[["Portefólio",get("portfolio_url")],["LinkedIn",get("linkedin_url")]].map(([label,value])=>{const href=safeExternalLink(value);return href?'<li><a href="'+escape(href)+'">'+escape(label)+'</a></li>':"";}).join("");
    const section=(title,value)=>value?'<h4>'+escape(title)+'</h4><p>'+escape(value)+'</p>':"";
    return (photoUrl?'<img src="'+escape(photoUrl)+'" alt="Fotografia">':"")+
      '<h3>'+escape(get("full_name"))+'</h3>'+
      (get("headline")?'<p><strong>'+escape(get("headline"))+'</strong></p>':'<p><strong>'+escape(get("specialty"))+'</strong></p>')+
      '<p>'+[get("phone"),get("email")].filter(Boolean).map(escape).join(" · ")+'</p>'+
      section("Resumo profissional",get("description"))+
      section("Competências",get("skills"))+
      section("Experiência profissional",get("work_experience"))+
      (rows.some(x=>x[1].trim())?'<h4>Informações profissionais</h4><ul>'+rows.filter(x=>x[1].trim()).map(x=>'<li><strong>'+escape(x[0])+':</strong> '+escape(x[1])+'</li>').join("")+'</ul>':"")+
      (links?'<h4>Ligações profissionais</h4><ul>'+links+'</ul>':"")+
      '<p style="margin-top:24px;color:#718346;font-weight:700">ATER · CONSTRUÇÃO E SERVIÇOS</p><p style="font-size:9px;color:#777">CV gerado com os dados fornecidos pelo profissional. A ATER não certifica automaticamente as informações apresentadas.</p>';
  };
  const cv=document.querySelector("#cv-preview"),showCv=()=>{if(!get("full_name")){const name=form.querySelector("#full_name");name.focus();message.textContent="Indique pelo menos o seu nome para gerar o CV. Pode completar os restantes dados depois.";message.classList.add("error");return false;}cv.innerHTML=makeCv();cv.hidden=false;message.classList.remove("error");message.textContent="Pré-visualização do CV pronta. Pode continuar a editar os dados antes de guardar em PDF.";return true;};
  document.querySelector("#preview-cv").addEventListener("click",showCv);
  document.querySelector("#download-cv").addEventListener("click",()=>{if(showCv())window.print();});
  form.addEventListener("submit",async event=>{
    event.preventDefault();if(!validatePhotoUrl()||!form.reportValidity()){message.classList.add("error");message.textContent="Verifique os campos obrigatórios e confirme que a fotografia usa um URL HTTPS válido.";return;}
    if(!db){message.classList.add("error");message.textContent="Execute a migração professionals-profile-cv.sql no Supabase antes de enviar.";return;}
    const data=new FormData(form),record={full_name:get("full_name"),email:get("email")||null,phone:get("phone"),specialty:get("specialty"),years_experience:get("years_experience"),description:get("description"),zone:get("zone"),neighborhood:get("neighborhood"),availability:get("availability"),work_mode:get("work_mode"),photos_status:get("photos_status"),languages:get("languages"),certifications:get("certifications"),headline:get("headline"),skills:get("skills"),work_experience:get("work_experience"),education:get("education"),portfolio_url:get("portfolio_url")||null,linkedin_url:get("linkedin_url")||null,consent_data:data.get("consent_data")==="on",consent_contact_public:data.get("consent_contact_public")==="true",consent_photo_public:data.get("consent_photo_public")==="true",status:"pending"};
    const button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="A enviar inscrição…";message.classList.remove("error");message.textContent="A guardar a inscrição…";
    try{
      const file=photo.files[0];if(file){
        const siteKey=window.ATER_TURNSTILE_SITE_KEY;
        const captchaToken=window.turnstile?.getResponse?.(window.ATER_TURNSTILE_WIDGET_ID);
        if(!siteKey||siteKey.includes("CONFIGURE")||!captchaToken)throw new Error("Para proteger o envio de fotografias, a verificação de segurança ainda precisa de ser configurada. Pode enviar a inscrição sem fotografia ou tentar mais tarde.");
        const uploadData=new FormData();uploadData.append("file",file);uploadData.append("turnstile_token",captchaToken);
        const response=await fetch(window.ATER_SUPABASE_URL+"/functions/v1/upload-professional-photo",{method:"POST",headers:{apikey:window.ATER_SUPABASE_ANON_KEY,Authorization:"Bearer "+window.ATER_SUPABASE_ANON_KEY},body:uploadData});
        const payload=await response.json().catch(()=>({}));if(!response.ok)throw new Error(payload.error||"O envio protegido da fotografia falhou.");record.profile_photo_url=payload.publicUrl;
      }else if(get("profile_photo_url")){const candidate=get("profile_photo_url");if(!/^https:\/\//i.test(candidate))throw new Error("Use um URL HTTPS para a fotografia.");record.profile_photo_url=candidate;}
      const result=await db.from("professionals").insert(record);if(result.error)throw result.error;
      form.reset();photoUrl="";preview.hidden=true;cv.hidden=true;if(window.turnstile&&window.ATER_TURNSTILE_WIDGET_ID!==null)window.turnstile.reset(window.ATER_TURNSTILE_WIDGET_ID);progress();if(count)count.textContent="0";message.textContent="Inscrição recebida. Ficou pendente de análise pela ATER.";
    }catch(error){console.error(error);message.classList.add("error");const code=error?.code ? " (código "+error.code+")" : "";
      const detail=String(error?.message||"").trim();
      let friendly="Não foi possível guardar a inscrição.";
      if(error?.code==="42501") friendly="O Supabase recusou a gravação por falta de permissão. Verifique a política de inscrição pública (RLS).";
      else if(error?.code==="23505") friendly="Já existe um registo com estes dados. Verifique se já enviou a inscrição.";
      else if(error?.code==="42P01") friendly="A tabela de profissionais não foi encontrada. Confirme a migração professionals.sql.";
      else if(error?.code==="42703") friendly="A base de dados ainda não tem um dos campos do formulário. Confirme as migrações de perfil profissional.";
      else if(/fetch|network|load failed/i.test(detail)) friendly="Não foi possível contactar o Supabase. Verifique a ligação à internet e tente novamente.";
      message.textContent=friendly+(detail ? " Detalhe: "+detail : "")+code;}
    finally{button.disabled=false;button.innerHTML='Enviar inscrição gratuita <span>↗</span>';}
  });
})();