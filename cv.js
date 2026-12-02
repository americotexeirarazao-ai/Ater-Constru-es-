(()=> {
  const f=document.querySelector("#cv-form"),s=document.querySelector("#cv-status"),key="ater_cv_draft_v1",fields=["name","headline","phone","email","location","photo_url","summary","experience","skills","education","languages","links"];
  let photo="",timer;
  const put=(id,v)=>{const el=document.querySelector("#"+id);if(el)el.textContent=v||"";};
  const safePhotoUrl=value=>{
    const raw=String(value||"").trim();
    if(!raw)return "";
    try{const url=new URL(raw);return url.protocol==="https:"?url.href:"";}catch{return "";}
  };
  function render(){
    const d=new FormData(f);
    put("out-name",d.get("name")||"O seu nome");
    put("out-headline",d.get("headline"));
    put("out-contact",[d.get("phone"),d.get("email"),d.get("location")].filter(Boolean).join(" · "));
    ["summary","experience","skills","education"].forEach(k=>put("out-"+k,d.get(k)));
    put("out-other",[d.get("languages"),d.get("links")].filter(Boolean).join(" · "));
    const im=document.querySelector("#out-photo"),src=photo||safePhotoUrl(d.get("photo_url"));
    if(src){im.src=src;im.hidden=false;}else{im.removeAttribute("src");im.hidden=true;}
  }
  function save(){
    const d={};fields.forEach(k=>d[k]=f.elements[k]?.value||"");d.photo=photo;
    try{localStorage.setItem(key,JSON.stringify(d));s.textContent="Dados guardados automaticamente neste aparelho.";}
    catch(e){s.textContent="Armazenamento local cheio; pode imprimir o CV.";}
  }
  function restore(){
    try{
      const d=JSON.parse(localStorage.getItem(key)||"{}");
      fields.forEach(k=>{if(f.elements[k]&&typeof d[k]==="string")f.elements[k].value=d[k];});
      photo=typeof d.photo==="string"&&d.photo.startsWith("data:image/")?d.photo:"";
      if(photo){document.querySelector("#photo-img").src=photo;document.querySelector("#photo-preview").hidden=false;}
    }catch(e){s.textContent="Não foi possível recuperar o rascunho guardado neste aparelho.";}
    render();
  }
  f.addEventListener("input",()=>{render();clearTimeout(timer);timer=setTimeout(save,350);});
  f.addEventListener("change",()=>{render();save();});
  f.elements.photo_file.addEventListener("change",()=>{
    const file=f.elements.photo_file.files[0];if(!file)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2*1024*1024){
      s.textContent="Escolha uma fotografia JPG, PNG ou WEBP até 2 MB.";f.elements.photo_file.value="";return;
    }
    const reader=new FileReader();
    reader.onload=()=>{photo=String(reader.result);document.querySelector("#photo-img").src=photo;document.querySelector("#photo-preview").hidden=false;render();save();};
    reader.onerror=()=>{s.textContent="Não foi possível ler a fotografia. Tente novamente.";};
    reader.readAsDataURL(file);
  });
  f.elements.photo_url.addEventListener("input",()=>{
    const value=f.elements.photo_url.value.trim();
    if(value){
      photo="";
      if(!safePhotoUrl(value)){s.textContent="Para a fotografia por URL, utilize um endereço HTTPS válido.";document.querySelector("#out-photo").hidden=true;}
      else render();
    }else render();
  });
  document.querySelector("#out-photo").addEventListener("error",event=>{
    event.currentTarget.hidden=true;s.textContent="A fotografia não pôde ser carregada. Confirme o endereço ou escolha uma imagem do aparelho.";
  });
  document.querySelector("#save-pdf").addEventListener("click",()=>{
    if(!f.elements.name.value.trim()){s.textContent="Introduza pelo menos o nome.";f.elements.name.focus();return;}
    if(f.elements.photo_url.value.trim()&&!safePhotoUrl(f.elements.photo_url.value)){s.textContent="Corrija o endereço HTTPS da fotografia antes de guardar o CV.";f.elements.photo_url.focus();return;}
    render();window.print();
  });
  document.querySelector("#clear-data").addEventListener("click",()=>{
    if(!confirm("Apagar os dados guardados neste aparelho?"))return;
    localStorage.removeItem(key);f.reset();photo="";document.querySelector("#photo-preview").hidden=true;render();s.textContent="Dados locais apagados.";
  });
  restore();
})();