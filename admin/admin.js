(() => {
  const url = window.ATER_SUPABASE_URL;
  const key = window.ATER_SUPABASE_ANON_KEY;
  const configured = url && key && !url.includes("COLOQUE_AQUI") && !key.includes("COLOQUE_AQUI");
  const loginView = document.querySelector("#login-view");
  const dashboard = document.querySelector("#dashboard");
  const loginMessage = document.querySelector("#login-message");
  const dashboardMessage = document.querySelector("#dashboard-message");
  document.querySelector("#year").textContent = new Date().getFullYear();

  if (!configured || !window.supabase) {
    loginMessage.textContent = "Configuração do Supabase indisponível. Confirme a ligação pública do projecto.";
    return;
  }
  const client = window.supabase.createClient(url, key, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const message = (el, text) => { if(el) el.textContent = text; };
  const errorText = (label, error) => label + ": " + (error?.message || error?.code || "erro desconhecido");

  async function checkAdmin(session) {
    if (!session) { loginView.hidden=false; dashboard.hidden=true; return; }
    const role = session.user?.app_metadata?.role;
    if (role !== "ater_admin") {
      await client.auth.signOut();
      message(loginMessage,"Esta conta não tem permissões de administrador. Confirme se o papel ater_admin está em app_metadata e volte a iniciar sessão.");
      loginView.hidden=false; dashboard.hidden=true; return;
    }
    loginView.hidden=true; dashboard.hidden=false;
    await loadDashboard();
  }

  async function loadDashboard() {
    message(dashboardMessage,"A actualizar dados…");
    const results = await Promise.all([
      client.from("inquiries").select("id,name,email,service,status,created_at").order("created_at",{ascending:false}).limit(100),
      client.from("projects").select("id,title,location,published,created_at").order("created_at",{ascending:false}),
      client.from("inquiries").select("id",{count:"exact",head:true}).eq("status","novo"),
      client.from("professionals").select("id,code,full_name,phone,specialty,zone,years_experience,availability,status,consent_contact_public,created_at").order("created_at",{ascending:false}).limit(200)
    ]);
    const [inq, projects, fresh, professionals] = results;
    const errors = [];

    if (!inq.error) {
      document.querySelector("#total-inquiries").textContent=inq.data.length;
      const body=document.querySelector("#inquiries-list"); body.replaceChildren();
      if(!inq.data.length) body.innerHTML='<tr><td colspan="5">Ainda não existem pedidos.</td></tr>';
      inq.data.forEach(item=>{
        const tr=document.createElement("tr");
        [item.name,item.service,new Date(item.created_at).toLocaleDateString("pt-PT"),item.status,item.email].forEach(value=>{
          const td=document.createElement("td"); td.textContent=value||"—"; tr.append(td);
        });
        body.append(tr);
      });
    } else errors.push(errorText("Pedidos",inq.error));

    if (!fresh.error) document.querySelector("#new-inquiries").textContent=fresh.count ?? 0;
    else errors.push(errorText("Contagem de pedidos",fresh.error));

    if (!projects.error) {
      document.querySelector("#total-projects").textContent=projects.data.filter(p=>p.published).length;
      const list=document.querySelector("#projects-list"); list.replaceChildren();
      projects.data.forEach(project=>{
        const row=document.createElement("div"); row.className="project-item";
        const title=document.createElement("strong"); title.textContent=project.title;
        const meta=document.createElement("small"); meta.textContent=(project.location||"Sem localização")+" · "+(project.published?"Publicado":"Rascunho");
        row.append(title,meta); list.append(row);
      });
    } else errors.push(errorText("Projectos",projects.error));

    const pros=document.querySelector("#professionals-list");
    pros.replaceChildren();
    if (!professionals.error) {
      document.querySelector("#total-professionals").textContent=professionals.data.length;
      if(!professionals.data.length){
        const tr=document.createElement("tr");const td=document.createElement("td");td.colSpan=7;td.textContent="A tabela foi consultada, mas ainda não existem inscrições visíveis para esta conta.";tr.append(td);pros.append(tr);
      }
      const labels={pending:"Pendente",approved:"Aprovado",unavailable:"Indisponível",suspended:"Suspenso",rejected:"Rejeitado"};
      professionals.data.forEach(person=>{
        const tr=document.createElement("tr");
        const identity=document.createElement("td");identity.textContent=(person.code||"Sem código")+" · "+person.full_name;
        const specialty=document.createElement("td");specialty.textContent=person.specialty;
        const zone=document.createElement("td");zone.textContent=person.zone;
        const experience=document.createElement("td");experience.textContent=person.years_experience;
        const availability=document.createElement("td");availability.textContent=person.availability;
        const phone=document.createElement("td");phone.textContent=person.consent_contact_public?person.phone:(person.phone+" (privado)");
        const actions=document.createElement("td");
        const state=document.createElement("strong");state.textContent=labels[person.status]||person.status;actions.append(state);
        const select=document.createElement("select");select.setAttribute("aria-label","Alterar estado de "+person.full_name);
        [["pending","Pendente"],["approved","Aprovar"],["unavailable","Indisponível"],["suspended","Suspender"],["rejected","Rejeitar"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;option.selected=value===person.status;select.append(option);});
        select.addEventListener("change",async()=>{
          select.disabled=true;
          const {error}=await client.from("professionals").update({status:select.value}).eq("id",person.id);
          if(error){message(dashboardMessage,errorText("Não foi possível alterar o estado",error));select.value=person.status;select.disabled=false;return;}
          message(dashboardMessage,"Estado da inscrição "+(person.code||"") +" actualizado.");
          await loadDashboard();
        });
        actions.append(document.createElement("br"),select);
        tr.append(identity,specialty,zone,experience,availability,phone,actions);pros.append(tr);
      });
    } else {
      document.querySelector("#total-professionals").textContent="Erro";
      const tr=document.createElement("tr");const td=document.createElement("td");td.colSpan=7;td.textContent=errorText("Inscrições de profissionais",professionals.error);tr.append(td);pros.append(tr);
      errors.push(errorText("Profissionais",professionals.error));
    }
    message(dashboardMessage,errors.length ? "Algumas áreas não carregaram: "+errors.join(" | ") : "Dados actualizados com sucesso.");
  }

  document.querySelector("#login-form").addEventListener("submit",async event=>{
    event.preventDefault(); message(loginMessage,"A validar acesso…");
    const {data,error}=await client.auth.signInWithPassword({email:document.querySelector("#email").value,password:document.querySelector("#password").value});
    if(error){message(loginMessage,"Não foi possível iniciar sessão. Verifique as credenciais.");return;}
    await checkAdmin(data.session);
  });
  document.querySelector("#logout").addEventListener("click",async()=>{await client.auth.signOut();await checkAdmin(null);});
  document.querySelector("#refresh").addEventListener("click",loadDashboard);
  document.querySelector("#project-form").addEventListener("submit",async event=>{
    event.preventDefault(); const form=event.currentTarget; const data=new FormData(form);
    const record={title:data.get("title"),location:data.get("location"),category:data.get("category"),image_url:data.get("image_url")||null,description:data.get("description")||"",published:data.get("published")==="on"};
    const {error}=await client.from("projects").insert(record);
    if(error){message(dashboardMessage,errorText("Não foi possível guardar o projecto",error));return;}
    form.reset(); message(dashboardMessage,"Projecto adicionado."); await loadDashboard();
  });
  client.auth.getSession().then(({data})=>checkAdmin(data.session));
  client.auth.onAuthStateChange((_event,session)=>checkAdmin(session));
})();