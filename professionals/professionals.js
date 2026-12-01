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
  photoUrlInput?.addEventListener("input",()=>{const value=photoUrlInput.value.trim();if(value){photoUrl=value;photoImg.src=value;preview.hidden=false;}else if(!photo.files?.length){photoUrl="";preview.hidden=true;}});
  photo?.addEventListener("change",()=>{const file=photo.files[0];if(!file){preview.hidden=true;photoUrl="";return;}if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>3*1024*1024){photo.value="";message.textContent="A fotografia deve ser JPG, PNG ou WEBP até 3 MB.";message.classList.add("error");return;}const reader=new FileReader();reader.onload=()=>{photoUrl=String(reader.result);photoImg.src=photoUrl;preview.hidden=false;};reader.readAsDataURL(file);});
  const get=n=>String(new FormData(form).get(n)||"").trim();
  const escape=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const makeCv=()=>{const rows=[["Especialidade",get("specialty")],["Experiência",get("years_experience")],["Zona",get("zone")+" "+get("neighborhood")],["Disponibilidade",get("availability")],["Modo de trabalho",get("work_mode")],["Idiomas",get("languages")],["Formação e certificados",get("certifications")]];return (photoUrl?'<img src="'+escape(photoUrl)+'" alt="Fotografia">':"")+'<h3>'+escape(get("full_name"))+'</h3><p><strong>'+escape(get("specialty"))+'</strong></p><p>'+[get("phone"),get("email")].filter(Boolean).map(escape).join(" · ")+'</p><h4>Perfil profissional</h4><p>'+escape(get("description")||"Profissional da rede ATER.")+'</p><h4>Experiência e competências</h4><ul>'+rows.filter(x=>x[1].trim()).map(x=>'<li><strong>'+escape(x[0])+':</strong> '+escape(x[1])+'</li>').join("")+'</ul><p style="margin-top:24px;color:#718346;font-weight:700">ATER · CONSTRUÇÃO E SERVIÇOS</p><p style="font-size:9px;color:#777">CV gerado com os dados fornecidos pelo profissional. A ATER não certifica automaticamente as informações apresentadas.</p>';};
  const cv=document.querySelector("#cv-preview"),showCv=()=>{if(!form.reportValidity()){message.textContent="Preencha os campos obrigatórios antes de gerar o CV.";return false;}cv.innerHTML=makeCv();cv.hidden=false;return true;};
  document.querySelector("#preview-cv").addEventListener("click",showCv);
  document.querySelector("#download-cv").addEventListener("click",()=>{if(showCv())window.print();});
  form.addEventListener("submit",async event=>{
    event.preventDefault();if(!form.reportValidity()){message.classList.add("error");message.textContent="Verifique os campos obrigatórios.";return;}
    if(!db){message.classList.add("error");message.textContent="Execute a migração professionals-profile-cv.sql no Supabase antes de enviar.";return;}
    const data=new FormData(form),record={full_name:get("full_name"),email:get("email")||null,phone:get("phone"),specialty:get("specialty"),years_experience:get("years_experience"),description:get("description"),zone:get("zone"),neighborhood:get("neighborhood"),availability:get("availability"),work_mode:get("work_mode"),photos_status:get("photos_status"),languages:get("languages"),certifications:get("certifications"),headline:get("headline"),skills:get("skills"),work_experience:get("work_experience"),education:get("education"),portfolio_url:get("portfolio_url")||null,linkedin_url:get("linkedin_url")||null,consent_data:data.get("consent_data")==="on",consent_contact_public:data.get("consent_contact_public")==="true",consent_photo_public:data.get("consent_photo_public")==="true",status:"pending"};
    const button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="A enviar inscrição…";message.classList.remove("error");message.textContent="A guardar a inscrição…";
    try{
      const file=photo.files[0];if(file){const path=crypto.randomUUID()+"."+({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type];const uploaded=await db.storage.from("ater-professional-photos").upload(path,file,{upsert:false,contentType:file.type});if(uploaded.error)throw uploaded.error;record.profile_photo_url=db.storage.from("ater-professional-photos").getPublicUrl(path).data.publicUrl;}else if(get("profile_photo_url")){const candidate=get("profile_photo_url");if(!/^https:\/\//i.test(candidate))throw new Error("Use um URL HTTPS para a fotografia.");record.profile_photo_url=candidate;}
      const result=await db.from("professionals").insert(record);if(result.error)throw result.error;
      form.reset();photoUrl="";preview.hidden=true;cv.hidden=true;progress();if(count)count.textContent="0";message.textContent="Inscrição recebida. Ficou pendente de análise pela ATER.";
    }catch(error){console.error(error);message.classList.add("error");message.textContent="Não foi possível guardar. Confirme a migração professionals-profile-cv.sql e tente novamente.";}
    finally{button.disabled=false;button.innerHTML='Enviar inscrição gratuita <span>↗</span>';}
  });
})();