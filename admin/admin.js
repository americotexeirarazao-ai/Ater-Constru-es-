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
    const owner = session.user?.app_metadata?.role === "ater_admin";
    let member = null;
    if (!owner) {
      const membership = await client.from("ater_admin_members").select("role,active,display_name").eq("user_id",session.user.id).maybeSingle();
      if (membership.error || !membership.data || !membership.data.active) {
        await client.auth.signOut();
        message(loginMessage,"Esta conta ainda não tem acesso à equipa ATER. Peça ao administrador principal para a autorizar.");
        loginView.hidden=false; dashboard.hidden=true; return;
      }
      member = membership.data;
    }
    loginView.hidden=true; dashboard.hidden=false;
    const welcome=document.querySelector(".welcome .muted");
    if(welcome) welcome.textContent=owner ? "Acesso de administrador principal." : "Sessão: "+(member.display_name || session.user.email)+" · Função: "+member.role;
    const teamForm=document.querySelector("#team-member-form");
    if(teamForm) teamForm.hidden=!owner;
    await loadDashboard();
  }

  async function loadDashboard() {
    message(dashboardMessage,"A actualizar dados…");
    const results = await Promise.all([
      client.from("inquiries").select("id,name,email,phone,service,location,neighborhood,budget_range,message,status,created_at").order("created_at",{ascending:false}).limit(100),
      client.from("projects").select("id,title,location,published,created_at").order("created_at",{ascending:false}),
      client.from("inquiries").select("id",{count:"exact",head:true}).eq("status","novo"),
      client.from("professionals").select("id,code,full_name,phone,specialty,zone,years_experience,availability,status,consent_contact_public,created_at").order("created_at",{ascending:false}).limit(200),
      client.from("ater_admin_members").select("user_id,display_name,role,active,created_at").order("created_at",{ascending:false})
    ]);
    const [inq, projects, fresh, professionals, members] = results;
    const errors = [];

    if (!inq.error) {
      document.querySelector("#total-inquiries").textContent=inq.data.length;
      const body=document.querySelector("#inquiries-list"); body.replaceChildren();
      if(!inq.data.length) body.innerHTML='<tr><td colspan="6">Ainda não existem pedidos.</td></tr>';
      inq.data.forEach(item=>{
        const tr=document.createElement("tr");
        [item.name,item.service,[item.location,item.neighborhood].filter(Boolean).join(" · ")||"—",new Date(item.created_at).toLocaleDateString("pt-PT"),item.status,[item.phone,item.email].filter(Boolean).join(" · ")||"—"].forEach(value=>{
          const td=document.createElement("td"); td.textContent=value||"—"; tr.append(td);
        });
        tr.title=[item.message,item.budget_range ? "Orçamento: "+item.budget_range : ""].filter(Boolean).join("\\n");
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
        const tr=document.createElement("tr");const td=document.createElement("td");td.colSpan=8;td.textContent="A tabela foi consultada, mas ainda não existem inscrições visíveis para esta conta.";tr.append(td);pros.append(tr);
      }
      const labels={pending:"Pendente",approved:"Aprovado",unavailable:"Indisponível",suspended:"Suspenso",rejected:"Rejeitado"};
      professionals.data.forEach(person=>{
        const tr=document.createElement("tr");
        const identity=document.createElement("td");identity.textContent=(person.code||"Sem código")+" · "+person.full_name;
        const specialty=document.createElement("td");specialty.textContent=person.specialty;
        const zone=document.createElement("td");zone.textContent=person.zone;
        const experience=document.createElement("td");experience.textContent=person.years_experience;
        const availability=document.createElement("td");availability.textContent=person.availability;
        const consent=document.createElement("td");consent.textContent=person.consent_contact_public?"Autorizou publicação":"Não autorizou publicação";consent.className=person.consent_contact_public?"consent-yes":"consent-no";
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
        tr.append(identity,specialty,zone,experience,availability,consent,phone,actions);pros.append(tr);
      });
    } else {
      document.querySelector("#total-professionals").textContent="Erro";
      const tr=document.createElement("tr");const td=document.createElement("td");td.colSpan=8;td.textContent=errorText("Inscrições de profissionais",professionals.error);tr.append(td);pros.append(tr);
      errors.push(errorText("Profissionais",professionals.error));
    }
    const teamList=document.querySelector("#team-list");
    if(teamList){
      teamList.replaceChildren();
      if(members.error){
        const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.textContent=errorText("Equipa administrativa",members.error);tr.append(td);teamList.append(tr);
        errors.push(errorText("Equipa",members.error));
      } else if(!members.data.length){
        const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.textContent="Ainda não existem membros adicionais.";tr.append(td);teamList.append(tr);
      } else members.data.forEach(person=>{
        const tr=document.createElement("tr");
        const name=document.createElement("td");name.textContent=person.display_name||"Sem nome";
        const id=document.createElement("td");id.textContent=person.user_id;
        const role=document.createElement("td");role.textContent=({admin:"Administrador",operator:"Operador",moderator:"Moderador"})[person.role]||person.role;
        const status=document.createElement("td");status.textContent=person.active?"Activo":"Desactivado";
        const action=document.createElement("td");
        const button=document.createElement("button");button.className="ghost";button.type="button";button.textContent=person.active?"Desactivar":"Reactivar";
        button.addEventListener("click",async()=>{
          button.disabled=true;
          const {error}=await client.from("ater_admin_members").update({active:!person.active}).eq("user_id",person.user_id);
          if(error){message(dashboardMessage,errorText("Não foi possível alterar o acesso",error));button.disabled=false;return;}
          await loadDashboard();
        });
        action.append(button);tr.append(name,id,role,status,action);teamList.append(tr);
      });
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
  document.querySelector("#team-member-form")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const form=event.currentTarget;const data=new FormData(form);
    const record={user_id:String(data.get("user_id")||"").trim(),display_name:String(data.get("display_name")||"").trim(),role:String(data.get("role")||"operator"),active:true};
    if(!/^[0-9a-f-]{36}$/i.test(record.user_id)){message(dashboardMessage,"Introduza um UUID válido, copiado do utilizador criado em Supabase Auth.");return;}
    const {error}=await client.from("ater_admin_members").upsert(record,{onConflict:"user_id"});
    if(error){message(dashboardMessage,errorText("Não foi possível adicionar membro",error));return;}
    form.reset();message(dashboardMessage,"Acesso da equipa actualizado.");await loadDashboard();
  });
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