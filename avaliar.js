(() => {
  const form=document.querySelector("#review-form"), message=document.querySelector("#review-message");
  const params=new URLSearchParams(location.search), token=params.get("token");
  const ready=window.supabase&&window.ATER_SUPABASE_URL&&window.ATER_SUPABASE_ANON_KEY&&!window.ATER_SUPABASE_URL.includes("COLOQUE_AQUI");
  if(!token||!ready){form.hidden=true;message.textContent="Este convite não é válido. Solicite um novo convite à equipa ATER.";return;}
  const db=window.supabase.createClient(window.ATER_SUPABASE_URL,window.ATER_SUPABASE_ANON_KEY);
  form.addEventListener("submit",async e=>{
    e.preventDefault();const button=form.querySelector('button[type="submit"]');button.disabled=true;message.textContent="A enviar avaliação…";
    try{
      const data=new FormData(form);
      const {error}=await db.rpc("submit_verified_review",{p_token:token,p_reviewer_name:String(data.get("reviewer_name")||"").trim(),p_rating:Number(data.get("rating")),p_comment:String(data.get("comment")||"").trim()});
      if(error)throw error;
      form.reset();form.hidden=true;history.replaceState(null,"",location.pathname);message.textContent="Obrigado! A sua avaliação foi recebida e ficará pendente de revisão pela equipa ATER.";
    }catch(error){message.textContent=error.message||"Não foi possível enviar. Confirme o convite e tente novamente.";button.disabled=false;}
  });
})();