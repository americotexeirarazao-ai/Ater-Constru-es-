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
  const errorText = (label, error) => {
    const code = String(error?.code || "").toUpperCase();
    const raw = String(error?.message || error?.details || "").trim();
    const technical = code ? " [" + code + "]" : "";
    let explanation = raw || "Ocorreu um erro inesperado.";
    if (code === "42501" || /permission denied|row-level security|rls/i.test(raw)) {
      explanation = "A conta não tem permissão para esta operação. Confirme a função da equipa e as políticas RLS no Supabase.";
    } else if (code === "42P01" || code === "PGRST205" || /could not find the table|does not exist/i.test(raw)) {
      explanation = "A tabela ou recurso ainda não existe no Supabase, ou a API ainda não reconhece a migração. Confirme o SQL correspondente.";
    } else if (code === "42703" || code === "PGRST204" || /column .* does not exist|schema cache/i.test(raw)) {
      explanation = "A estrutura da tabela está diferente do que o painel espera. Confirme as colunas e actualize o schema cache do Supabase.";
    } else if (code === "23505") {
      explanation = "Já existe um registo com os mesmos dados únicos. Verifique se este registo já foi criado.";
    } else if (code === "23503") {
      explanation = "Este registo depende de outro que não existe ou já foi removido. Actualize as listas relacionadas e tente novamente.";
    } else if (/failed to fetch|networkerror|fetch failed|load failed/i.test(raw)) {
      explanation = "Não foi possível contactar o Supabase. Verifique a Internet e a configuração pública do projecto.";
    } else if (/jwt expired|token.*expired/i.test(raw)) {
      explanation = "A sessão expirou. Termine a sessão e entre novamente.";
    }
    return label + ": " + explanation + technical;
  };

  let inquiriesChart=null, professionalsChart=null;
  function renderAdminCharts(inquiries=[], professionals=[]) {
    if(!window.Chart)return;
    const inquiryCanvas=document.querySelector("#inquiries-chart");
    const professionalCanvas=document.querySelector("#professionals-chart");
    const statusLabels=[["novo","Novos"],["em_analise","Em análise"],["respondido","Respondidos"],["arquivado","Arquivados"]];
    const inquiryValues=statusLabels.map(([key])=>inquiries.filter(item=>item.status===key).length);
    const professionalLabels=[["pending","Pendentes"],["approved","Aprovados"],["unavailable","Indisponíveis"],["suspended","Suspensos"],["rejected","Rejeitados"]];
    const professionalValues=professionalLabels.map(([key])=>professionals.filter(item=>item.status===key).length);
    if(inquiryCanvas){
      if(inquiriesChart)inquiriesChart.destroy();
      inquiriesChart=new Chart(inquiryCanvas,{type:"bar",data:{labels:statusLabels.map(item=>item[1]),datasets:[{label:"Pedidos",data:inquiryValues,backgroundColor:["#c5d66b","#9aab6b","#6d927c","#aab2a9"],borderRadius:8,maxBarThickness:42}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0},grid:{color:"#edf0e8"}},x:{grid:{display:false}}}}});
    }
    if(professionalCanvas){
      if(professionalsChart)professionalsChart.destroy();
      professionalsChart=new Chart(professionalCanvas,{type:"doughnut",data:{labels:professionalLabels.map(item=>item[1]),datasets:[{data:professionalValues,backgroundColor:["#d7b96e","#91a64b","#6d927c","#8b8f9b","#bb7770"],borderWidth:2,borderColor:"#fff",hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,cutout:"66%",plugins:{legend:{position:"bottom",labels:{boxWidth:10,usePointStyle:true,padding:14,font:{size:11}}}}}});
    }
  }

  async function checkAdmin(session) {
    if (!session) { loginView.hidden=false; dashboard.hidden=true; return; }
    const owner = session.user?.app_metadata?.role === "ater_admin";
    canManageTeam=owner;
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

  function applyProfessionalFilters(){
    const list=document.querySelector("#professionals-list");
    if(!list)return;
    const query=(document.querySelector("#professional-search-admin")?.value||"").trim().toLocaleLowerCase("pt");
    const status=document.querySelector("#professional-status-filter")?.value||"all";
    const availability=document.querySelector("#professional-availability-filter")?.value||"all";
    const rows=[...list.querySelectorAll("tr[data-status]")];
    let visibleCount=0;
    const counts={pending:0,approved:0,unavailable:0,suspended:0,rejected:0};
    rows.forEach(row=>{
      const rowStatus=row.dataset.status||"pending";
      counts[rowStatus]=(counts[rowStatus]||0)+1;
      const matches=row.textContent.toLocaleLowerCase("pt").includes(query)
        &&(status==="all"||rowStatus===status)
        &&(availability==="all"||row.dataset.availability===availability);
      row.hidden=!matches;
      if(matches)visibleCount++;
    });
    const summary=document.querySelector("#professional-status-summary");
    if(summary){
      const labels=[["pending","Pendentes"],["approved","Aprovados"],["unavailable","Indisponíveis"],["suspended","Suspensos"],["rejected","Rejeitados"]];
      summary.textContent="A mostrar "+visibleCount+" de "+rows.length+" inscrições carregadas · "+labels.map(([key,label])=>label+": "+(counts[key]||0)).join(" · ");
    }
  }
  let inquiryCache=[];
  let canManageTeam=false;
  function renderInquiryRows(){
    const body=document.querySelector("#inquiries-list");
    if(!body)return;
    const query=(document.querySelector("#inquiry-search")?.value||"").trim().toLocaleLowerCase("pt");
    const status=document.querySelector("#inquiry-status-filter")?.value||"all";
    const rows=inquiryCache.filter(item=>{
      const haystack=[item.name,item.email,item.phone,item.service,item.location,item.neighborhood,item.message].filter(Boolean).join(" ").toLocaleLowerCase("pt");
      return haystack.includes(query)&&(status==="all"||item.status===status);
    });
    body.replaceChildren();
    if(!rows.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=7;td.textContent=inquiryCache.length?"Nenhum pedido corresponde à pesquisa.":"Ainda não existem pedidos.";tr.append(td);body.append(tr);return;}
    const labels={novo:"Novo",em_analise:"Em análise",respondido:"Respondido",arquivado:"Arquivado"};
    rows.forEach(item=>{
      const tr=document.createElement("tr");
      [item.name,item.service,[item.location,item.neighborhood].filter(Boolean).join(" · ")||"—",new Date(item.created_at).toLocaleDateString("pt-PT"),labels[item.status]||item.status,[item.phone,item.email].filter(Boolean).join(" · ")||"—"].forEach(value=>{const td=document.createElement("td");td.textContent=value||"—";tr.append(td);});
      const actions=document.createElement("td");actions.className="inquiry-actions";
      const details=document.createElement("button");details.type="button";details.className="ghost";details.textContent="Ver pedido";
      details.addEventListener("click",()=>{const extra=[item.message,item.budget_range?"Orçamento indicado: "+item.budget_range:"",item.email?"Email: "+item.email:""].filter(Boolean).join("\n\n");window.alert("Pedido de "+item.name+"\n\n"+extra);});
      const select=document.createElement("select");select.setAttribute("aria-label","Estado do pedido de "+item.name);
      [["novo","Novo"],["em_analise","Em análise"],["respondido","Respondido"],["arquivado","Arquivado"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;option.selected=value===item.status;select.append(option);});
      select.addEventListener("change",async()=>{select.disabled=true;const {error}=await client.from("inquiries").update({status:select.value}).eq("id",item.id);if(error){message(dashboardMessage,errorText("Não foi possível actualizar o pedido",error));select.value=item.status;select.disabled=false;return;}item.status=select.value;message(dashboardMessage,"Estado do pedido actualizado.");renderInquiryRows();});
      actions.append(details,select);tr.append(actions);body.append(tr);
    });
  }
  async function fetchAllRows(query, pageSize=200) {
    const rows=[];
    for(let offset=0; ; offset+=pageSize){
      const {data,error}=await query.range(offset,offset+pageSize-1);
      if(error)return {data:null,error};
      rows.push(...(data||[]));
      if(!data||data.length<pageSize)break;
    }
    return {data:rows,error:null};
  }

  async function loadDashboard() {
    message(dashboardMessage,"A actualizar dados…");
    const results = await Promise.all([
      fetchAllRows(client.from("inquiries").select("id,name,email,phone,service,location,neighborhood,budget_range,message,status,created_at").order("created_at",{ascending:false}),100),
      fetchAllRows(client.from("projects").select("id,title,location,category,description,image_url,published,created_at").order("created_at",{ascending:false}),200),
      client.from("inquiries").select("id",{count:"exact",head:true}).eq("status","novo"),
      fetchAllRows(client.from("professionals").select("id,code,full_name,phone,email,specialty,zone,years_experience,availability,status,consent_contact_public,profile_photo_url,consent_photo_public,languages,certifications,headline,skills,work_experience,education,portfolio_url,linkedin_url,work_mode,description,neighborhood,created_at").order("created_at",{ascending:false}),200),
      fetchAllRows(client.from("ater_admin_members").select("user_id,display_name,role,active,created_at").order("created_at",{ascending:false}),200)
    ]);
    const [inq, projects, fresh, professionals, members] = results;
    renderAdminCharts(inq.data||[],professionals.data||[]);
    const errors = [];

    if (!inq.error) {
      document.querySelector("#total-inquiries").textContent=inq.data.length;
      inquiryCache=inq.data||[];
      renderInquiryRows();
    } else errors.push(errorText("Pedidos",inq.error));

    if (!fresh.error) document.querySelector("#new-inquiries").textContent=fresh.count ?? 0;
    else errors.push(errorText("Contagem de pedidos",fresh.error));

    if (!projects.error) {
      document.querySelector("#total-projects").textContent=projects.data.filter(p=>p.published).length;
      const list=document.querySelector("#projects-list"); list.replaceChildren();
      if(!projects.data.length){list.textContent="Ainda não existem projectos no painel.";}
      projects.data.forEach(project=>{
        const row=document.createElement("div"); row.className="project-item";
        const info=document.createElement("div"); info.className="project-item-info";
        const title=document.createElement("strong"); title.textContent=project.title;
        const meta=document.createElement("small"); meta.textContent=(project.location||"Sem localização")+" · "+project.category+" · "+(project.published?"Publicado":"Rascunho");
        info.append(title,meta); row.append(info);
        const actions=document.createElement("div"); actions.className="project-actions";
        const edit=document.createElement("button"); edit.type="button";edit.className="ghost";edit.textContent="Editar";
        edit.addEventListener("click",()=>{
          const form=document.querySelector("#project-form");
          form.elements.project_id.value=project.id;
          form.elements.title.value=project.title||"";
          form.elements.location.value=project.location||"";
          form.elements.category.value=project.category||"Construção";
          form.elements.image_url.value=project.image_url||"";
          form.elements.description.value=project.description||"";
          form.elements.published.checked=!!project.published;
          document.querySelector("#save-project").textContent="Actualizar projecto";
          document.querySelector("#cancel-project-edit").hidden=false;
          form.scrollIntoView({behavior:"smooth",block:"center"});
        });
        const remove=document.createElement("button");remove.type="button";remove.className="ghost danger";remove.textContent="Eliminar";
        remove.addEventListener("click",async()=>{
          if(!confirm("Eliminar o projecto «"+project.title+"»? Esta acção não pode ser desfeita."))return;
          remove.disabled=true;
          const {error}=await client.from("projects").delete().eq("id",project.id);
          if(error){message(dashboardMessage,errorText("Não foi possível eliminar o projecto",error));remove.disabled=false;return;}
          message(dashboardMessage,"Projecto eliminado.");await loadDashboard();
        });
        actions.append(edit,remove);row.append(actions);list.append(row);
      });
    }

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
        tr.dataset.status=person.status||"pending";
        tr.dataset.availability=person.availability||"";
        const identity=document.createElement("td");identity.textContent=(person.code||"Sem código")+" · "+person.full_name+(person.profile_photo_url&&person.consent_photo_public?" · Fotografia autorizada":"");
        const specialty=document.createElement("td");specialty.textContent=person.specialty;
        const zone=document.createElement("td");zone.textContent=person.zone;
        const experience=document.createElement("td");experience.textContent=person.years_experience;
        const availability=document.createElement("td");availability.textContent=person.availability;
        const consent=document.createElement("td");consent.textContent=person.consent_contact_public?"Autorizou publicação no directório":"Sem autorização — perfil oculto no directório público";consent.className=person.consent_contact_public?"consent-yes":"consent-no";consent.title="A ATER não publica o perfil nem o telefone sem autorização expressa do profissional.";
        const phone=document.createElement("td");phone.textContent=person.consent_contact_public?person.phone:(person.phone+" (privado)");
        const actions=document.createElement("td");
        const details=document.createElement("button");details.type="button";details.className="ghost";details.textContent="Ficha + histórico";details.addEventListener("click",()=>openProfessionalDetails(person));actions.append(details);const edit=document.createElement("button");edit.type="button";edit.className="ghost";edit.textContent="Editar perfil";edit.addEventListener("click",()=>openProfessionalEditor(person));actions.append(edit);
        const state=document.createElement("strong");state.textContent=person.status==="approved"&&!person.consent_contact_public?"Aprovado · oculto do público":(labels[person.status]||person.status);state.title=person.status==="approved"&&!person.consent_contact_public?"A aprovação administrativa não substitui a autorização do profissional para divulgação pública.":"";actions.append(state);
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
        applyProfessionalFilters();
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
        if(canManageTeam) action.append(button); else action.textContent="Gestão reservada ao administrador principal";
        tr.append(name,id,role,status,action);teamList.append(tr);
      });
    }
    message(dashboardMessage,errors.length ? "Algumas áreas não carregaram: "+errors.join(" | ") : "Dados actualizados com sucesso.");
    await Promise.all([loadReviews(),loadCustomers(),loadOperations(),loadComplaints(),loadActivity(),loadProjectCosts(),loadProjectReport()]);
  }

  const detailPanel=document.querySelector("#professional-detail-panel");
  async function openProfessionalDetails(person){
    if(!detailPanel)return;
    detailPanel.hidden=false;detailPanel.replaceChildren();
    const heading=document.createElement("h3");heading.textContent=(person.code||"Profissional")+" · "+person.full_name;detailPanel.append(heading);
    if(person.profile_photo_url&&person.consent_photo_public){const img=document.createElement("img");img.className="admin-profile-photo";img.src=person.profile_photo_url;img.alt="Fotografia autorizada de "+person.full_name;detailPanel.append(img);}
    const fields=[["Título profissional",person.headline],["Especialidade",person.specialty],["Zona",person.zone],["Bairro",person.neighborhood],["Experiência",person.years_experience],["Disponibilidade",person.availability],["Modo de trabalho",person.work_mode],["Telefone",person.phone],["Email",person.email],["Resumo",person.description],["Competências",person.skills],["Experiência detalhada",person.work_experience],["Formação",person.education],["Certificados",person.certifications],["Idiomas",person.languages],["Portefólio",person.portfolio_url],["LinkedIn",person.linkedin_url],["Contacto público",person.consent_contact_public?"Autorizado":"Não autorizado"],["Fotografia pública",person.consent_photo_public?"Autorizada":"Não autorizada"]];
    const grid=document.createElement("div");grid.className="admin-profile-details";
    fields.forEach(([label,value])=>{if(!value)return;const item=document.createElement("div");const strong=document.createElement("strong");strong.textContent=label;const span=document.createElement("span");span.textContent=String(value);item.append(strong,span);grid.append(item);});
    detailPanel.append(grid);
    const workTitle=document.createElement("h4");workTitle.textContent="Histórico de trabalhos atribuídos directamente";detailPanel.append(workTitle);
    const workHistory=document.createElement("div");workHistory.className="admin-profile-history";workHistory.textContent="A carregar trabalhos…";detailPanel.append(workHistory);
    const {data:workRows,error:workError}=await fetchAllRows(client.from("project_tasks").select("title,status,priority,due_date,created_at,project:projects(title,location),team:teams(name)").eq("assigned_professional_id",person.id).order("created_at",{ascending:false}),100);
    workHistory.replaceChildren();
    if(workError){workHistory.textContent="Histórico de trabalhos indisponível. Confirme se a migração de atribuição individual foi executada."; }
    else if(!workRows?.length){workHistory.textContent="Ainda não existem etapas atribuídas directamente a este profissional."; }
    else workRows.forEach(task=>{const row=document.createElement("article");const title=document.createElement("strong");title.textContent=task.title;const status=document.createElement("small");status.textContent=({todo:"Por iniciar",in_progress:"Em execução",blocked:"Bloqueada",done:"Concluída",cancelled:"Cancelada"})[task.status]||task.status;const meta=document.createElement("p");meta.textContent=[task.project?.title,task.project?.location,task.team?.name,task.due_date?"Prazo: "+new Date(task.due_date+"T00:00:00").toLocaleDateString("pt-PT"):""].filter(Boolean).join(" · ");row.append(title,status,meta);workHistory.append(row);});
    const historyTitle=document.createElement("h4");historyTitle.textContent="Histórico de alterações do perfil";detailPanel.append(historyTitle);
    const history=document.createElement("div");history.className="admin-profile-history";history.textContent="A carregar histórico…";detailPanel.append(history);
    const close=document.createElement("button");close.type="button";close.className="ghost";close.textContent="Fechar ficha";close.addEventListener("click",()=>{detailPanel.hidden=true;});detailPanel.append(close);
    detailPanel.scrollIntoView({behavior:"smooth",block:"start"});
    const {data,error}=await fetchAllRows(client.from("professional_activity").select("event_type,changed_fields,old_status,new_status,created_at").eq("professional_id",person.id).order("created_at",{ascending:false}),100);
    history.replaceChildren();
    if(error){history.textContent="Histórico indisponível. Execute a migração SQL actualizada e confirme as permissões.";return;}
    if(!data||!data.length){history.textContent="Ainda não há alterações registadas.";return;}
    data.forEach(item=>{const row=document.createElement("article");const title=document.createElement("strong");title.textContent=item.event_type==="created"?"Inscrição criada":item.event_type==="status_changed"?"Estado alterado":"Perfil actualizado";const meta=document.createElement("small");meta.textContent=new Date(item.created_at).toLocaleString("pt-PT");const desc=document.createElement("p");desc.textContent=[item.old_status&&item.new_status?"Estado: "+item.old_status+" → "+item.new_status:"",Array.isArray(item.changed_fields)&&item.changed_fields.length?"Campos: "+item.changed_fields.join(", "):""].filter(Boolean).join(" · ");row.append(title,meta,desc);history.append(row);});
  }
  const professionalForm=document.querySelector("#professional-edit-form");
  function openProfessionalEditor(person){
    const f=professionalForm;f.hidden=false;f.elements.id.value=person.id;
    ["full_name","phone","email","specialty","headline","zone","neighborhood","years_experience","availability","work_mode","description","skills","work_experience","education","certifications","languages","portfolio_url","linkedin_url","profile_photo_url"].forEach(k=>{if(f.elements[k])f.elements[k].value=person[k]||"";});
    f.elements.consent_contact_public.checked=!!person.consent_contact_public;f.elements.consent_photo_public.checked=!!person.consent_photo_public;f.scrollIntoView({behavior:"smooth",block:"center"});
  }
  document.querySelector("#cancel-professional-edit")?.addEventListener("click",()=>{professionalForm.reset();professionalForm.hidden=true;});
  professionalForm?.addEventListener("submit",async event=>{
    event.preventDefault();const f=event.currentTarget,submitButton=f.querySelector('button[type="submit"]');if(submitButton?.disabled)return;if(submitButton)submitButton.disabled=true;const d=new FormData(f),id=String(d.get("id")||"");
    const record={full_name:String(d.get("full_name")||"").trim(),phone:String(d.get("phone")||"").trim(),email:String(d.get("email")||"").trim()||null,specialty:String(d.get("specialty")||"").trim(),headline:String(d.get("headline")||"").trim(),zone:String(d.get("zone")||"").trim(),neighborhood:String(d.get("neighborhood")||"").trim(),years_experience:String(d.get("years_experience")||""),availability:String(d.get("availability")||""),work_mode:String(d.get("work_mode")||""),description:String(d.get("description")||""),skills:String(d.get("skills")||""),work_experience:String(d.get("work_experience")||""),education:String(d.get("education")||""),certifications:String(d.get("certifications")||""),languages:String(d.get("languages")||""),portfolio_url:String(d.get("portfolio_url")||"").trim()||null,linkedin_url:String(d.get("linkedin_url")||"").trim()||null};
    const file=d.get("profile_photo_file");
    try{
      if(file&&file.size){if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>3*1024*1024)throw new Error("Use JPG, PNG ou WEBP até 3 MB.");const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type];const path=crypto.randomUUID()+"."+ext;const up=await client.storage.from("ater-professional-photos").upload(path,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;record.profile_photo_url=client.storage.from("ater-professional-photos").getPublicUrl(path).data.publicUrl;}
      else {const photoUrl=String(d.get("profile_photo_url")||"").trim();if(photoUrl){if(!/^https:\/\//i.test(photoUrl))throw new Error("Use um URL HTTPS para a fotografia.");record.profile_photo_url=photoUrl;}}
      const {error}=await client.from("professionals").update(record).eq("id",id);if(error)throw error;
      f.hidden=true;f.reset();message(dashboardMessage,"Perfil actualizado. As autorizações públicas originais foram preservadas.");await loadDashboard();
    }catch(error){message(dashboardMessage,errorText("Não foi possível actualizar o perfil",error));}finally{if(submitButton)submitButton.disabled=false;}
  });
  document.querySelector("#login-form").addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]');if(button?.disabled)return;if(button)button.disabled=true;message(loginMessage,"A validar acesso…");
    try{const {data,error}=await client.auth.signInWithPassword({email:document.querySelector("#email").value,password:document.querySelector("#password").value});
    if(error)throw error;await checkAdmin(data.session);
    }catch(error){message(loginMessage,errorText("Não foi possível iniciar sessão",error));}finally{if(button)button.disabled=false;}
  });
  document.querySelector("#logout").addEventListener("click",async()=>{await client.auth.signOut();await checkAdmin(null);});
  document.querySelector("#refresh").addEventListener("click",loadDashboard);
  document.querySelector("#inquiry-search")?.addEventListener("input",renderInquiryRows);
  document.querySelector("#inquiry-status-filter")?.addEventListener("change",renderInquiryRows);
  document.querySelector("#professional-search-admin")?.addEventListener("input",applyProfessionalFilters);
  document.querySelector("#professional-status-filter")?.addEventListener("change",applyProfessionalFilters);
  document.querySelector("#professional-availability-filter")?.addEventListener("change",applyProfessionalFilters);
  document.querySelector("#team-member-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]');if(button?.disabled)return;if(button)button.disabled=true;
    try{const data=new FormData(form);const record={user_id:String(data.get("user_id")||"").trim(),display_name:String(data.get("display_name")||"").trim(),role:String(data.get("role")||"operator"),active:true};
    if(!/^[0-9a-f-]{36}$/i.test(record.user_id))throw new Error("Introduza um UUID válido, copiado do utilizador criado em Supabase Auth.");
    const {error}=await client.from("ater_admin_members").upsert(record,{onConflict:"user_id"});if(error)throw error;
    form.reset();message(dashboardMessage,"Acesso da equipa actualizado.");await loadDashboard();
    }catch(error){message(dashboardMessage,errorText("Não foi possível actualizar o acesso da equipa",error));}finally{if(button)button.disabled=false;}
  });
  const projectForm=document.querySelector("#project-form");
  const cancelProjectEdit=()=>{
    projectForm.reset();projectForm.elements.project_id.value="";
    document.querySelector("#save-project").textContent="Guardar projecto";
    document.querySelector("#cancel-project-edit").hidden=true;
  };
  document.querySelector("#cancel-project-edit").addEventListener("click",cancelProjectEdit);
  async function uploadProjectImage(file,projectId){
    if(!file)return null;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw new Error("Use imagens JPG, PNG ou WEBP até 8 MB.");
    const extension=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type];
    const path=projectId+"/"+crypto.randomUUID()+"."+extension;
    const {error}=await client.storage.from("ater-projects").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:file.type});
    if(error)throw error;
    return client.storage.from("ater-projects").getPublicUrl(path).data.publicUrl;
  }
  projectForm.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget;const data=new FormData(form);
    const save=document.querySelector("#save-project");save.disabled=true;
    try{
      const projectId=String(data.get("project_id")||"").trim()||crypto.randomUUID();
      let imageUrl=String(data.get("image_url")||"").trim()||null;
      const cover=data.get("cover_file");
      if(cover&&cover.size)imageUrl=await uploadProjectImage(cover,projectId);
      const record={title:String(data.get("title")||"").trim(),location:String(data.get("location")||"").trim(),category:String(data.get("category")||"Construção"),image_url:imageUrl,description:String(data.get("description")||"").trim(),published:data.get("published")==="on"};
      const editing=!!String(data.get("project_id")||"").trim();
      const result=editing?await client.from("projects").update(record).eq("id",projectId):await client.from("projects").insert({id:projectId,...record});
      if(result.error)throw result.error;
      const files=Array.from(data.getAll("gallery_files")).filter(file=>file&&file.size);
      for(const file of files){
        const url=await uploadProjectImage(file,projectId);
        const {error}=await client.from("project_images").insert({project_id:projectId,image_url:url,alt_text:record.title});
        if(error)throw error;
      }
      cancelProjectEdit();message(dashboardMessage,"Projecto guardado. "+files.length+" fotografia(s) adicional(is) carregada(s).");await loadDashboard();
    }catch(error){message(dashboardMessage,errorText("Não foi possível guardar o projecto",error));}
    finally{save.disabled=false;}
  });


  async function loadOperations(){
    const teamsBody=document.querySelector("#work-teams-list");
    const tasksBody=document.querySelector("#work-tasks-list");
    if(!teamsBody||!tasksBody)return;
    const [teams,members,pros,projects,tasks]=await Promise.all([
      fetchAllRows(client.from("teams").select("id,name,specialty,zone,description,status,created_at").order("created_at",{ascending:false}),200),
      fetchAllRows(client.from("team_members").select("id,team_id,professional_id,member_role,professional:professionals(full_name,code,specialty)").order("created_at"),200),
      fetchAllRows(client.from("professionals").select("id,full_name,code,specialty,zone").eq("status","approved").order("full_name"),200),
      fetchAllRows(client.from("projects").select("id,title,location").order("created_at",{ascending:false}),200),
      fetchAllRows(client.from("project_tasks").select("id,project_id,title,description,status,priority,due_date,assigned_team_id,assigned_professional_id,project:projects(title),team:teams(name),professional:professionals!project_tasks_assigned_professional_id_fkey(full_name,code)").order("created_at",{ascending:false}),200)
    ]);
    const showError=(body,cols,label,error)=>{body.replaceChildren();const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=cols;td.textContent=errorText(label,error);tr.append(td);body.append(tr);};
    if(teams.error){teamsBody.textContent=errorText("Equipas",teams.error);message(dashboardMessage,errorText("Equipas",teams.error));return;}
    const teamRows=teams.data||[], memberRows=members.data||[];
    const fillSelect=(selector,items,placeholder,labelFn)=>{const select=document.querySelector(selector);if(!select)return;const old=select.value;select.replaceChildren(new Option(placeholder,""));items.forEach(item=>select.add(new Option(labelFn(item),item.id)));if(items.some(x=>x.id===old))select.value=old;};
    fillSelect("#team-member-team",teamRows.filter(t=>t.status==="active"),"Seleccione a equipa",t=>t.name+" · "+(t.zone||"Sem zona"));
    fillSelect("#task-team",teamRows.filter(t=>t.status==="active"),"Por atribuir",t=>t.name);
    if(!pros.error)fillSelect("#team-member-professional",pros.data||[],"Seleccione o profissional",p=>(p.code||"")+" · "+p.full_name+" · "+p.specialty);
     if(!pros.error)fillSelect("#task-professional",pros.data||[],"Sem profissional individual",p=>(p.code||"")+" · "+p.full_name+" · "+p.specialty);
    if(!projects.error)fillSelect("#task-project",projects.data||[],"Seleccione o projecto",p=>p.title+" · "+(p.location||""));
    teamsBody.replaceChildren();
    if(!teamRows.length){teamsBody.textContent="Ainda não existem equipas. Crie a primeira no formulário acima.";}
    teamRows.forEach(team=>{
      const card=document.createElement("article");card.className="project-item";
      const info=document.createElement("div");info.className="project-item-info";
      const title=document.createElement("strong");title.textContent=team.name+" · "+(team.status==="active"?"Activa":team.status==="inactive"?"Inactiva":"Arquivada");
      const meta=document.createElement("small");meta.textContent=[team.specialty,team.zone,team.description].filter(Boolean).join(" · ")||"Sem descrição";
      const roster=document.createElement("small");const list=memberRows.filter(m=>m.team_id===team.id);roster.textContent=list.length?list.map(m=>(m.professional?.full_name||"Profissional")+" ("+(m.member_role||"Membro")+")").join(" · "):"Sem profissionais associados";
      info.append(title,meta,roster);card.append(info);
      const actions=document.createElement("div");actions.className="project-actions";
      const toggle=document.createElement("button");toggle.type="button";toggle.className="ghost";toggle.textContent=team.status==="active"?"Desactivar":"Activar";
      toggle.addEventListener("click",async()=>{toggle.disabled=true;const {error}=await client.from("teams").update({status:team.status==="active"?"inactive":"active"}).eq("id",team.id);if(error){message(dashboardMessage,errorText("Estado da equipa",error));toggle.disabled=false;return;}await loadOperations();});
      actions.append(toggle);card.append(actions);teamsBody.append(card);
      list.forEach(member=>{
        const line=document.createElement("div");line.className="project-item";
        const label=document.createElement("small");label.textContent="↳ "+(member.professional?.full_name||"Profissional")+" · "+member.member_role;
        const remove=document.createElement("button");remove.type="button";remove.className="ghost danger";remove.textContent="Remover";remove.addEventListener("click",async()=>{if(!confirm("Remover este profissional da equipa?"))return;const {error}=await client.from("team_members").delete().eq("id",member.id);if(error){message(dashboardMessage,errorText("Remover membro",error));return;}await loadOperations();});
        line.append(label,remove);teamsBody.append(line);
      });
    });
    tasksBody.replaceChildren();
    if(tasks.error)showError(tasksBody,6,"Tarefas",tasks.error);
    else if(!(tasks.data||[]).length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent="Ainda não existem etapas registadas.";tr.append(td);tasksBody.append(tr);}
    else (tasks.data||[]).forEach(task=>{
      const tr=document.createElement("tr");
      const title=document.createElement("td");title.textContent=(task.project?.title||"Projecto")+" · "+task.title+(task.description?" — "+task.description:"");
      const team=document.createElement("td");team.textContent=[task.team?.name,task.professional?.full_name?(task.professional.code||"")+" · "+task.professional.full_name:""].filter(Boolean).join(" / ")||"Por atribuir";
      const priority=document.createElement("td");priority.textContent=({low:"Baixa",normal:"Normal",high:"Alta",urgent:"Urgente"})[task.priority]||task.priority;
      const due=document.createElement("td");due.textContent=task.due_date?new Date(task.due_date+"T00:00:00").toLocaleDateString("pt-PT"):"—";
      const status=document.createElement("td");const select=document.createElement("select");select.setAttribute("aria-label","Estado da tarefa "+task.title);
      [["todo","Por iniciar"],["in_progress","Em execução"],["blocked","Bloqueada"],["done","Concluída"],["cancelled","Cancelada"]].forEach(([v,l])=>select.add(new Option(l,v)));select.value=task.status;status.append(select);
      const action=document.createElement("td");const save=document.createElement("button");save.type="button";save.className="ghost";save.textContent="Guardar estado";save.addEventListener("click",async()=>{save.disabled=true;const {error}=await client.from("project_tasks").update({status:select.value}).eq("id",task.id);if(error){message(dashboardMessage,errorText("Actualizar tarefa",error));save.disabled=false;return;}message(dashboardMessage,"Estado da etapa actualizado.");save.disabled=false;await Promise.all([loadOperations(),loadProjectReport()]);});action.append(save);
      tr.append(title,team,priority,due,status,action);tasksBody.append(tr);
    });
    if(members.error)message(dashboardMessage,errorText("Membros das equipas",members.error));
    if(pros.error)message(dashboardMessage,errorText("Profissionais para equipas",pros.error));
    if(projects.error)message(dashboardMessage,errorText("Projectos para tarefas",projects.error));
  }
  document.querySelector("#work-team-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,data=new FormData(form),button=form.querySelector('button[type="submit"]');button.disabled=true;
    const record={name:String(data.get("name")||"").trim(),specialty:String(data.get("specialty")||"").trim(),zone:String(data.get("zone")||"").trim(),description:String(data.get("description")||"").trim(),status:"active"};
    const {error}=await client.from("teams").insert(record);
    if(error)message(dashboardMessage,errorText("Criar equipa",error));else{form.reset();message(dashboardMessage,"Equipa criada.");await loadOperations();}
    button.disabled=false;
  });
  document.querySelector("#team-professional-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,data=new FormData(form),button=form.querySelector('button[type="submit"]');button.disabled=true;
    const record={team_id:String(data.get("team_id")||""),professional_id:String(data.get("professional_id")||""),member_role:String(data.get("member_role")||"Membro").trim()||"Membro"};
    const {error}=await client.from("team_members").insert(record);
    if(error)message(dashboardMessage,errorText("Adicionar profissional à equipa",error));else{form.reset();message(dashboardMessage,"Profissional associado à equipa.");await loadOperations();}
    button.disabled=false;
  });
  document.querySelector("#work-task-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,data=new FormData(form),button=form.querySelector('button[type="submit"]');button.disabled=true;
    const record={project_id:String(data.get("project_id")||""),title:String(data.get("title")||"").trim(),description:String(data.get("description")||"").trim(),assigned_team_id:String(data.get("assigned_team_id")||"")||null,assigned_professional_id:String(data.get("assigned_professional_id")||"")||null,priority:String(data.get("priority")||"normal"),due_date:String(data.get("due_date")||"")||null};
    const {error}=await client.from("project_tasks").insert(record);
    if(error)message(dashboardMessage,errorText("Registar etapa",error));else{form.reset();message(dashboardMessage,"Etapa registada.");await Promise.all([loadOperations(),loadProjectReport()]);}
    button.disabled=false;
  });
  document.querySelector("#refresh-operations")?.addEventListener("click",loadOperations);

  async function loadProjectReport(){
    const select=document.querySelector("#report-project"),content=document.querySelector("#project-report-content");
    if(!select||!content)return;
    const previous=select.value;
    const [projects,tasks,costs,complaints]=await Promise.all([
      client.from("projects").select("id,title,location,created_at").order("created_at",{ascending:false}),
      client.from("project_tasks").select("id,project_id,title,status,priority,due_date").order("created_at",{ascending:false}),
      client.from("project_cost_items").select("id,project_id,quantity,estimated_unit_cost,actual_total"),
      client.from("complaints").select("id,project_id,subject,status,priority,created_at").order("created_at",{ascending:false})
    ]);
    const failure=projects.error||tasks.error||costs.error||complaints.error;
    if(failure){content.textContent=errorText("Relatório da obra",failure);message(dashboardMessage,errorText("Relatório da obra",failure));return;}
    const projectRows=projects.data||[];
    select.replaceChildren(new Option("Seleccione um projecto",""));
    projectRows.forEach(p=>select.add(new Option(p.title,p.id)));
    if(previous&&projectRows.some(p=>p.id===previous))select.value=previous;
    const project=projectRows.find(p=>p.id===select.value);
    if(!project){content.replaceChildren();const note=document.createElement("p");note.className="notice";note.textContent=projectRows.length?"Seleccione uma obra para consultar o relatório.":"Ainda não existem projectos registados.";content.append(note);return;}
    const projectTasks=(tasks.data||[]).filter(x=>x.project_id===project.id);
    const activeTasks=projectTasks.filter(x=>x.status!=="cancelled");
    const done=activeTasks.filter(x=>x.status==="done").length;
    const inProgress=activeTasks.filter(x=>x.status==="in_progress").length;
    const blocked=activeTasks.filter(x=>x.status==="blocked").length;
    const pending=activeTasks.filter(x=>x.status==="todo").length;
    const percent=activeTasks.length?Math.round(done/activeTasks.length*100):0;
    const projectCosts=(costs.data||[]).filter(x=>x.project_id===project.id);
    const estimated=projectCosts.reduce((sum,x)=>sum+(Number(x.quantity)||0)*(Number(x.estimated_unit_cost)||0),0);
    const actualKnown=projectCosts.filter(x=>x.actual_total!==null);
    const actual=actualKnown.reduce((sum,x)=>sum+(Number(x.actual_total)||0),0);
    const projectComplaints=(complaints.data||[]).filter(x=>x.project_id===project.id);
    const openComplaints=projectComplaints.filter(x=>!["resolved","closed"].includes(x.status));
    const localNow=new Date();const today=[localNow.getFullYear(),String(localNow.getMonth()+1).padStart(2,"0"),String(localNow.getDate()).padStart(2,"0")].join("-");
    const overdue=activeTasks.filter(x=>x.due_date&&x.due_date<today&&!["done","cancelled"].includes(x.status));
    content.replaceChildren();
    const heading=document.createElement("div");heading.className="report-project-heading";
    const name=document.createElement("h3");name.textContent=project.title;
    const location=document.createElement("p");location.textContent=project.location||"Localização não indicada";
    heading.append(name,location);content.append(heading);
    const grid=document.createElement("div");grid.className="report-metrics";
    const metric=(label,value,detail)=>{const card=document.createElement("article");const small=document.createElement("span");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value;card.append(small,strong);if(detail){const note=document.createElement("small");note.textContent=detail;card.append(note);}grid.append(card);};
    metric("Progresso",percent+"%",done+" de "+activeTasks.length+" etapas concluídas");
    metric("Em execução",String(inProgress),"Etapas actualmente em curso");
    metric("Bloqueadas",String(blocked),"Precisam de acompanhamento");
    metric("Por iniciar",String(pending),"Etapas ainda pendentes");
    metric("Custo estimado",moneyMZN(estimated),projectCosts.length+" registo(s) de custo");
    metric("Custo realizado",moneyMZN(actual),actualKnown.length+" de "+projectCosts.length+" custos apurados");
    metric("Ocorrências abertas",String(openComplaints.length),projectComplaints.length+" no total");
    metric("Etapas em atraso",String(overdue.length),"Prazo ultrapassado e não concluídas");
    content.append(grid);
    const progress=document.createElement("div");progress.className="report-progress";
    const progressLabel=document.createElement("div");progressLabel.className="report-progress-label";
    const progressText=document.createElement("strong");progressText.textContent="Execução das etapas";
    const progressValue=document.createElement("span");progressValue.textContent=percent+"%";
    progressLabel.append(progressText,progressValue);
    const track=document.createElement("div");track.className="report-progress-track";const fill=document.createElement("span");fill.style.width=percent+"%";track.append(fill);
    progress.append(progressLabel,track);content.append(progress);
    const addList=(title,items,empty,format)=>{
      const section=document.createElement("section");section.className="report-list";
      const h=document.createElement("h4");h.textContent=title;section.append(h);
      if(!items.length){const p=document.createElement("p");p.className="notice";p.textContent=empty;section.append(p);}
      else{const ul=document.createElement("ul");items.forEach(item=>{const li=document.createElement("li");li.textContent=format(item);ul.append(li);});section.append(ul);}
      content.append(section);
    };
    addList("Etapas que precisam de atenção",[...overdue,...projectTasks.filter(x=>x.status==="blocked"&&!overdue.some(y=>y.id===x.id))],"Não há etapas atrasadas ou bloqueadas.",x=>x.title+" · "+(x.status==="blocked"?"Bloqueada":"Em atraso"));
    addList("Ocorrências por resolver",openComplaints,"Não há ocorrências abertas.",x=>x.subject+" · "+(({open:"Aberta",investigating:"Em análise",resolved:"Resolvida",closed:"Fechada"})[x.status]||x.status));
    const foot=document.createElement("p");foot.className="notice";foot.textContent="Nota: custos realizados consideram apenas os valores já preenchidos; campos por apurar não entram no total.";content.append(foot);
  }
  document.querySelector("#report-project")?.addEventListener("change",loadProjectReport);
  document.querySelector("#refresh-project-report")?.addEventListener("click",loadProjectReport);
  const moneyMZN=value=>new Intl.NumberFormat("pt-MZ",{style:"currency",currency:"MZN",minimumFractionDigits:2}).format(Number(value)||0);
  let projectCostCache=[];
  const costCategoryLabels={material:"Materiais",labor:"Mão de obra",transport:"Transporte",equipment:"Equipamento",other:"Outros"};
  function exportProjectCosts(){
    const selected=document.querySelector("#cost-filter")?.value||"";
    const rows=projectCostCache.filter(item=>!selected||item.project_id===selected);
    if(!rows.length){message(dashboardMessage,"Não há custos para exportar com este filtro.");return;}
    const headers=["Projecto","Categoria","Descrição","Quantidade","Unidade","Custo estimado unitário (MZN)","Total estimado (MZN)","Total realizado (MZN)","Data"];
    const escapeCsv=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
    const lines=[headers,...rows.map(item=>[item.projects?.title||"Projecto",costCategoryLabels[item.category]||item.category,item.description,item.quantity,item.unit,item.estimated_unit_cost,(Number(item.quantity)||0)*(Number(item.estimated_unit_cost)||0),item.actual_total??"",item.created_at?new Date(item.created_at).toLocaleDateString("pt-PT"):""])]
      .map(row=>row.map(escapeCsv).join(";"));
    const blob=new Blob(["\uFEFF"+lines.join("\r\n")],{type:"text/csv;charset=utf-8;"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="ATER-custos-projecto.csv";document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
    message(dashboardMessage,"Ficheiro CSV preparado com "+rows.length+" registo(s).");
  }
  async function loadProjectCosts(){
    const body=document.querySelector("#project-costs-list");if(!body)return;
    const projectSelect=document.querySelector("#cost-project");
    const [projects,costs]=await Promise.all([
      fetchAllRows(client.from("projects").select("id,title").order("created_at",{ascending:false}),200),
      fetchAllRows(client.from("project_cost_items").select("id,project_id,category,description,quantity,unit,estimated_unit_cost,actual_total,projects(title),created_at").order("created_at",{ascending:false}),200)
    ]);
    if(projects.error||costs.error){body.innerHTML='<tr><td colspan="7">Não foi possível carregar custos. Confirme a migração SQL e as permissões.</td></tr>';message(dashboardMessage,errorText("Custos de projectos",projects.error||costs.error));return;}
    if(projectSelect){const previous=projectSelect.value;projectSelect.replaceChildren(new Option("Seleccione um projecto",""));(projects.data||[]).forEach(p=>projectSelect.add(new Option(p.title,p.id)));if(previous)projectSelect.value=previous;}
    const filterSelect=document.querySelector("#cost-filter");
    if(filterSelect){const previous=filterSelect.value;filterSelect.replaceChildren(new Option("Todos os projectos",""));(projects.data||[]).forEach(p=>filterSelect.add(new Option(p.title,p.id)));if(previous)filterSelect.value=previous;}
    projectCostCache=costs.data||[];
    const selected=filterSelect?.value||"";
    const visibleCosts=projectCostCache.filter(item=>!selected||item.project_id===selected);
    body.replaceChildren();let estimated=0,actual=0;
    (visibleCosts).forEach(item=>{
      const qty=Number(item.quantity)||0,est=qty*(Number(item.estimated_unit_cost)||0),act=item.actual_total===null?null:Number(item.actual_total);
      estimated+=est;if(act!==null)actual+=act;
      const tr=document.createElement("tr");
      [item.projects?.title||"Projecto",costCategoryLabels[item.category]||item.category,item.description,qty+" "+(item.unit||""),moneyMZN(est),act===null?"Por apurar":moneyMZN(act)].forEach(value=>{const td=document.createElement("td");td.textContent=value;tr.append(td);});
      const action=document.createElement("td");const remove=document.createElement("button");remove.type="button";remove.className="ghost danger";remove.textContent="Remover";remove.addEventListener("click",async()=>{if(!confirm("Remover este registo de custo?"))return;const {error}=await client.from("project_cost_items").delete().eq("id",item.id);if(error){message(dashboardMessage,errorText("Remoção",error));return;}await loadProjectCosts();});action.append(remove);tr.append(action);body.append(tr);
    });
    if(!visibleCosts.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=7;td.textContent=projectCostCache.length?"Não há custos para este projecto.":"Ainda não existem custos registados.";tr.append(td);body.append(tr);}
    const actualKnown=visibleCosts.filter(x=>x.actual_total!==null).length;
    const actualEl=document.querySelector("#cost-actual-total");if(actualEl)actualEl.textContent=moneyMZN(actual);
    const estEl=document.querySelector("#cost-estimated-total");if(estEl)estEl.textContent=moneyMZN(estimated);
    const diffEl=document.querySelector("#cost-difference-total");if(diffEl)diffEl.textContent=moneyMZN(actual-estimated);
    if(actualEl)actualEl.title=actualKnown+" registo(s) com custo realizado apurado";
  }
  document.querySelector("#project-cost-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]');button.disabled=true;
    const fd=new FormData(form),actual=String(fd.get("actual_total")||"").trim();
    const record={project_id:fd.get("project_id"),category:fd.get("category"),description:String(fd.get("description")).trim(),quantity:Number(fd.get("quantity")),unit:String(fd.get("unit")||"unidade").trim(),estimated_unit_cost:Number(fd.get("estimated_unit_cost")),actual_total:actual===""?null:Number(actual)};
    const {error}=await client.from("project_cost_items").insert(record);
    button.disabled=false;
    if(error){message(dashboardMessage,errorText("Não foi possível guardar o custo",error));return;}
    form.reset();form.elements.quantity.value="1";form.elements.unit.value="unidade";form.elements.estimated_unit_cost.value="0";
    message(dashboardMessage,"Custo de projecto registado.");await loadProjectCosts();
  });
  document.querySelector("#refresh-project-costs")?.addEventListener("click",loadProjectCosts);
  document.querySelector("#cost-filter")?.addEventListener("change",loadProjectCosts);
  document.querySelector("#export-project-costs")?.addEventListener("click",exportProjectCosts);
  async function loadComplaints(){
    const body=document.querySelector("#complaints-list");if(!body)return;
    const [items,customers,pros,projects]=await Promise.all([
      fetchAllRows(client.from("complaints").select("id,subject,description,status,priority,resolution_notes,created_at,updated_at,customer:customers(full_name,phone),professional:professionals(full_name,code),project:projects(title)").order("created_at",{ascending:false}),200),
      fetchAllRows(client.from("customers").select("id,full_name,phone").order("full_name"),200),
      fetchAllRows(client.from("professionals").select("id,full_name,code").order("full_name"),200),
      fetchAllRows(client.from("projects").select("id,title").order("created_at",{ascending:false}),200)
    ]);
    body.replaceChildren();
    if(items.error){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent=errorText("Ocorrências",items.error);tr.append(td);body.append(tr);return;}
    const fill=(selector,data,placeholder,label)=>{const el=document.querySelector(selector);if(!el)return;const old=el.value;el.replaceChildren(new Option(placeholder,""));(data||[]).forEach(x=>el.add(new Option(label(x),x.id)));if((data||[]).some(x=>x.id===old))el.value=old;};
    if(!customers.error)fill("#complaint-customer",customers.data,"Sem cliente associado",x=>x.full_name+" · "+x.phone);
    if(!pros.error)fill("#complaint-professional",pros.data,"Sem profissional associado",x=>(x.code||"")+" · "+x.full_name);
    if(!projects.error)fill("#complaint-project",projects.data,"Sem projecto associado",x=>x.title);
    if(!items.data.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent="Ainda não existem ocorrências registadas.";tr.append(td);body.append(tr);return;}
    const statusLabels={open:"Aberta",investigating:"Em análise",resolved:"Resolvida",closed:"Encerrada"};
    const priorityLabels={low:"Baixa",normal:"Normal",high:"Alta",urgent:"Urgente"};
    items.data.forEach(item=>{
      const tr=document.createElement("tr");
      const subject=document.createElement("td");const strong=document.createElement("strong");strong.textContent=item.subject;const desc=document.createElement("small");desc.textContent=item.description;subject.append(strong,desc);
      const priority=document.createElement("td");const psel=document.createElement("select");psel.setAttribute("aria-label","Prioridade de "+item.subject);Object.entries(priorityLabels).forEach(([v,l])=>psel.add(new Option(l,v)));psel.value=item.priority;priority.append(psel);
      const status=document.createElement("td");const ssel=document.createElement("select");ssel.setAttribute("aria-label","Estado de "+item.subject);Object.entries(statusLabels).forEach(([v,l])=>ssel.add(new Option(l,v)));ssel.value=item.status;status.append(ssel);
      const links=document.createElement("td");links.textContent=[item.customer?.full_name,item.professional?.full_name,item.project?.title].filter(Boolean).join(" · ")||"Sem associações";
      const date=document.createElement("td");date.textContent=new Date(item.created_at).toLocaleDateString("pt-PT");
      const actions=document.createElement("td");const detail=document.createElement("button");detail.type="button";detail.className="ghost";detail.textContent="Detalhes";
      detail.addEventListener("click",()=>openComplaintDetail(item));
      const save=document.createElement("button");save.type="button";save.className="ghost";save.textContent="Guardar";
      save.addEventListener("click",async()=>{if(save.disabled)return;save.disabled=true;try{const {error}=await client.from("complaints").update({status:ssel.value,priority:psel.value}).eq("id",item.id);if(error)throw error;message(dashboardMessage,"Ocorrência actualizada.");await Promise.all([loadComplaints(),loadActivity()]);}catch(error){message(dashboardMessage,errorText("Actualizar ocorrência",error));}finally{save.disabled=false;}});
      actions.append(detail,save);tr.append(subject,priority,status,links,date,actions);body.append(tr);
    });
  }
  function openComplaintDetail(item){
    const panel=document.querySelector("#complaint-detail");if(!panel)return;panel.hidden=false;panel.replaceChildren();
    const title=document.createElement("h3");title.textContent="Ocorrência · "+item.subject;
    const description=document.createElement("p");description.textContent=item.description;
    const form=document.createElement("form");form.className="project-form admin-data-form";
    const label=document.createElement("label");label.className="admin-field full";const span=document.createElement("span");span.textContent="Notas de resolução";const textarea=document.createElement("textarea");textarea.name="resolution_notes";textarea.rows=3;textarea.maxLength=5000;textarea.value=item.resolution_notes||"";label.append(span,textarea);
    const save=document.createElement("button");save.type="submit";save.className="primary";save.textContent="Guardar notas de resolução";
    form.append(label,save);form.addEventListener("submit",async event=>{event.preventDefault();if(save.disabled)return;save.disabled=true;try{const {error}=await client.from("complaints").update({resolution_notes:textarea.value.trim()}).eq("id",item.id);if(error)throw error;message(dashboardMessage,"Notas de resolução guardadas.");await loadComplaints();}catch(error){message(dashboardMessage,errorText("Guardar resolução",error));}finally{save.disabled=false;}});
    const close=document.createElement("button");close.type="button";close.className="ghost";close.textContent="Fechar";close.addEventListener("click",()=>panel.hidden=true);
    panel.append(title,description,form,close);panel.scrollIntoView({behavior:"smooth",block:"center"});
  }
  document.querySelector("#complaint-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,data=new FormData(form),button=form.querySelector('button[type="submit"]');if(button?.disabled)return;if(button)button.disabled=true;
    try{const record={subject:String(data.get("subject")||"").trim(),description:String(data.get("description")||"").trim(),priority:String(data.get("priority")||"normal"),customer_id:String(data.get("customer_id")||"")||null,professional_id:String(data.get("professional_id")||"")||null,project_id:String(data.get("project_id")||"")||null};
    const {error}=await client.from("complaints").insert(record);if(error)throw error;
    form.reset();message(dashboardMessage,"Ocorrência registada.");await Promise.all([loadComplaints(),loadActivity()]);
    }catch(error){message(dashboardMessage,errorText("Registar ocorrência",error));}finally{if(button)button.disabled=false;}
  });
  async function loadActivity(){
    const body=document.querySelector("#activity-list");if(!body)return;
    const {data,error}=await fetchAllRows(client.from("ater_admin_activity").select("id,actor_id,action,entity_type,entity_id,details,created_at").order("created_at",{ascending:false}),100);
    body.replaceChildren();
    if(error){body.textContent=errorText("Histórico de actividade",error);return;}
    if(!data.length){body.textContent="Ainda não existem registos automáticos de actividade.";return;}
    data.forEach(item=>{
      const row=document.createElement("article");row.className="project-item";
      const info=document.createElement("div");info.className="project-item-info";
      const title=document.createElement("strong");title.textContent=({INSERT:"Criação",UPDATE:"Actualização",DELETE:"Eliminação"})[item.action]||item.action;
      const meta=document.createElement("small");meta.textContent=(item.entity_type==="complaints"?"Ocorrência":item.entity_type==="project_tasks"?"Etapa de obra":item.entity_type)+" · "+new Date(item.created_at).toLocaleString("pt-PT");
      const details=document.createElement("small");details.textContent=Object.entries(item.details||{}).map(([k,v])=>k+": "+v).join(" · ")||"Sem detalhes adicionais";
      info.append(title,meta,details);row.append(info);body.append(row);
    });
  }
  document.querySelector("#refresh-complaints")?.addEventListener("click",loadComplaints);
  document.querySelector("#refresh-activity")?.addEventListener("click",loadActivity);

  let customerCache=[];
  async function loadCustomers(){
    const body=document.querySelector("#customers-list");if(!body)return;
    const [customers,inquiries]=await Promise.all([
      fetchAllRows(client.from("customers").select("id,full_name,phone,email,location,notes,created_at,updated_at").order("created_at",{ascending:false}),200),
      fetchAllRows(client.from("inquiries").select("id,customer_id,name,phone,service,location,status,created_at").order("created_at",{ascending:false}),200)
    ]);
    body.replaceChildren();
    if(customers.error){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent=errorText("Clientes",customers.error);tr.append(td);body.append(tr);return;}
    customerCache=customers.data||[];
    const countByCustomer=new Map();
    (inquiries.data||[]).forEach(q=>{if(q.customer_id)countByCustomer.set(q.customer_id,(countByCustomer.get(q.customer_id)||0)+1);});
    const query=(document.querySelector("#customer-search")?.value||"").trim().toLocaleLowerCase("pt");
    const rows=customerCache.filter(c=>[c.full_name,c.phone,c.email,c.location].filter(Boolean).join(" ").toLocaleLowerCase("pt").includes(query));
    if(!rows.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent=customerCache.length?"Nenhum cliente corresponde à pesquisa.":"Ainda não existem clientes registados.";tr.append(td);body.append(tr);return;}
    rows.forEach(c=>{
      const tr=document.createElement("tr");
      const name=document.createElement("td");name.textContent=c.full_name;
      const contact=document.createElement("td");contact.textContent=[c.phone,c.email].filter(Boolean).join(" · ");
      const location=document.createElement("td");location.textContent=c.location||"—";
      const count=document.createElement("td");count.textContent=String(countByCustomer.get(c.id)||0);
      const date=document.createElement("td");date.textContent=new Date(c.created_at).toLocaleDateString("pt-PT");
      const actions=document.createElement("td");
      const edit=document.createElement("button");edit.type="button";edit.className="ghost";edit.textContent="Editar";edit.addEventListener("click",()=>{const form=document.querySelector("#customer-form");form.elements.id.value=c.id;["full_name","phone","email","location","notes"].forEach(k=>form.elements[k].value=c[k]||"");form.scrollIntoView({behavior:"smooth",block:"center"});});
      const history=document.createElement("button");history.type="button";history.className="ghost";history.textContent="Histórico";history.addEventListener("click",()=>openCustomerHistory(c));
      const add=document.createElement("button");add.type="button";add.className="ghost";add.textContent="Registar contacto";add.addEventListener("click",async()=>{const note=prompt("Registe o contacto realizado (ex.: chamada, WhatsApp, reunião):");if(!note||note.trim().length<2)return;const {data:user}=await client.auth.getUser();const {error}=await client.from("customer_interactions").insert({customer_id:c.id,interaction_type:"note",summary:note.trim(),created_by:user.user?.id||null});if(error){message(dashboardMessage,errorText("Não foi possível guardar o contacto",error));return;}message(dashboardMessage,"Contacto registado no histórico.");openCustomerHistory(c);});
      actions.append(edit,history,add);tr.append(name,contact,location,count,date,actions);body.append(tr);
    });
  }
  async function openCustomerHistory(customer){
    const panel=document.querySelector("#customer-history-panel");if(!panel)return;
    panel.hidden=false;panel.replaceChildren();
    const title=document.createElement("h3");title.textContent="Histórico · "+customer.full_name;panel.append(title);
    const summary=document.createElement("p");summary.textContent=[customer.phone,customer.email,customer.location].filter(Boolean).join(" · ");panel.append(summary);
    if(customer.notes){const notes=document.createElement("p");notes.textContent="Notas internas: "+customer.notes;panel.append(notes);}
    const [interactions,inquiries]=await Promise.all([
      fetchAllRows(client.from("customer_interactions").select("interaction_type,summary,follow_up_at,created_at").eq("customer_id",customer.id).order("created_at",{ascending:false}),100),
      fetchAllRows(client.from("inquiries").select("name,service,location,status,created_at").eq("customer_id",customer.id).order("created_at",{ascending:false}),100)
    ]);
    const h=document.createElement("h4");h.textContent="Contactos registados";panel.append(h);
    if(interactions.error){const p=document.createElement("p");p.textContent=errorText("Histórico",interactions.error);panel.append(p);}
    else if(!interactions.data.length){const p=document.createElement("p");p.textContent="Ainda não existem contactos registados.";panel.append(p);}
    else interactions.data.forEach(item=>{const row=document.createElement("article");const strong=document.createElement("strong");strong.textContent=({call:"Chamada",whatsapp:"WhatsApp",meeting:"Reunião",email:"Email",note:"Nota",follow_up:"Seguimento"})[item.interaction_type]||"Contacto";const date=document.createElement("small");date.textContent=new Date(item.created_at).toLocaleString("pt-PT");const desc=document.createElement("p");desc.textContent=item.summary;row.append(strong,date,desc);panel.append(row);});
    const ih=document.createElement("h4");ih.textContent="Pedidos associados";panel.append(ih);
    if(!inquiries.error&&inquiries.data.length)inquiries.data.forEach(q=>{const row=document.createElement("p");row.textContent=q.service+" · "+(q.location||"Sem localização")+" · "+q.status+" · "+new Date(q.created_at).toLocaleDateString("pt-PT");panel.append(row);});
    const close=document.createElement("button");close.type="button";close.className="ghost";close.textContent="Fechar histórico";close.addEventListener("click",()=>panel.hidden=true);panel.append(close);
    panel.scrollIntoView({behavior:"smooth",block:"start"});
  }
  const customerForm=document.querySelector("#customer-form");
  customerForm?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]');if(button?.disabled)return;if(button)button.disabled=true;
    try{const d=new FormData(form),id=String(d.get("id")||"");
    const record={full_name:String(d.get("full_name")||"").trim(),phone:String(d.get("phone")||"").trim(),email:String(d.get("email")||"").trim()||null,location:String(d.get("location")||"").trim(),notes:String(d.get("notes")||"").trim(),source:"admin"};
    const result=id?await client.from("customers").update(record).eq("id",id).select("id").single():await client.from("customers").insert(record).select("id").single();if(result.error)throw result.error;
    const customerId=result.data.id;
    const {error:linkError}=await client.from("inquiries").update({customer_id:customerId}).eq("phone",record.phone).is("customer_id",null);
    form.reset();message(dashboardMessage,linkError?"Cliente guardado; alguns pedidos não puderam ser associados automaticamente.":"Cliente guardado e pedidos com o mesmo telefone associados.");await loadCustomers();
    }catch(error){message(dashboardMessage,errorText("Não foi possível guardar cliente",error));}finally{if(button)button.disabled=false;}
  });
  document.querySelector("#cancel-customer-edit")?.addEventListener("click",()=>customerForm?.reset());
  document.querySelector("#refresh-customers")?.addEventListener("click",loadCustomers);
  document.querySelector("#customer-search")?.addEventListener("input",loadCustomers);

  let reviewsCache=[];
  function renderReviews(){
    const body=document.querySelector("#reviews-list");if(!body)return;
    const filter=document.querySelector("#review-status-filter")?.value||"all";
    const visible=reviewsCache.filter(item=>filter==="all"||item.status===filter);
    body.replaceChildren();
    if(!visible.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent=reviewsCache.length?"Não existem avaliações neste estado.":"Ainda não existem avaliações.";tr.append(td);body.append(tr);return;}
    visible.forEach(item=>{
      const tr=document.createElement("tr");
      const customer=document.createElement("td");customer.textContent=item.reviewer_name||"Cliente";
      const professional=document.createElement("td");professional.textContent=(item.professional?.code?item.professional.code+" · ":"")+(item.professional?.full_name||"Profissional");
      const rating=document.createElement("td");const score=Math.max(0,Math.min(5,Number(item.rating)||0));rating.textContent="★".repeat(score)+"☆".repeat(5-score)+(item.comment?" — "+item.comment:"");
      const date=document.createElement("td");date.textContent=new Date(item.created_at).toLocaleDateString("pt-PT");
      const status=document.createElement("td");status.textContent=({pending:"Pendente",published:"Publicada",rejected:"Rejeitada",flagged:"Sinalizada"})[item.status]||item.status||"Desconhecido";
      const actions=document.createElement("td");
      if(item.status!=="published"){const approve=document.createElement("button");approve.type="button";approve.className="ghost";approve.textContent="Publicar";approve.addEventListener("click",()=>moderateReview(item.id,"published"));actions.append(approve);}
      if(item.status!=="rejected"){const reject=document.createElement("button");reject.type="button";reject.className="ghost danger";reject.textContent="Rejeitar";reject.addEventListener("click",()=>moderateReview(item.id,"rejected"));actions.append(reject);}
      tr.append(customer,professional,rating,date,status,actions);body.append(tr);
    });
  }
  async function loadReviews(){
    const [reviews,pros,inq]=await Promise.all([
      fetchAllRows(client.from("reviews").select("id,reviewer_name,rating,comment,status,created_at,professional:professionals(full_name,code)").order("created_at",{ascending:false}),100),
      fetchAllRows(client.from("professionals").select("id,full_name,code").in("status",["approved","unavailable"]).order("full_name"),200),
      fetchAllRows(client.from("inquiries").select("id,name,service,created_at").order("created_at",{ascending:false}),100)
    ]);
    if(reviews.error){const body=document.querySelector("#reviews-list");if(body){body.replaceChildren();const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent=errorText("Avaliações",reviews.error);tr.append(td);body.append(tr);}reviewsCache=[];}
    else {reviewsCache=reviews.data||[];renderReviews();}
    const professionalSelect=document.querySelector("#review-professional");
    if(professionalSelect&&!pros.error){const current=professionalSelect.value;professionalSelect.replaceChildren(new Option("Seleccione um profissional aprovado",""));pros.data.forEach(p=>professionalSelect.add(new Option((p.code||"")+" · "+p.full_name,p.id)));professionalSelect.value=current;}
    const inquirySelect=document.querySelector("#review-inquiry");
    if(inquirySelect&&!inq.error){const current=inquirySelect.value;inquirySelect.replaceChildren(new Option("Sem referência",""));inq.data.forEach(x=>inquirySelect.add(new Option(x.name+" · "+x.service+" · "+new Date(x.created_at).toLocaleDateString("pt-PT"),x.id)));inquirySelect.value=current;}
  }
  async function moderateReview(id,status){
    const note=status==="rejected"?(prompt("Motivo interno da rejeição (opcional):")||""):"";
    const {error}=await client.from("reviews").update({status,moderation_note:note,moderated_at:new Date().toISOString(),moderated_by:(await client.auth.getUser()).data.user?.id||null}).eq("id",id);
    if(error){message(dashboardMessage,errorText("Não foi possível moderar a avaliação",error));return;}
    message(dashboardMessage,status==="published"?"Avaliação publicada no directório.":"Avaliação rejeitada.");await loadReviews();
  }
  document.querySelector("#review-invite-form")?.addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),result=document.querySelector("#review-invite-result");
    const professionalId=form.elements.professional_id.value,inquiryId=form.elements.inquiry_id.value||null;
    if(!professionalId){result.textContent="Seleccione um profissional.";return;}
    button.disabled=true;result.textContent="A gerar convite seguro…";
    try{
      const bytes=crypto.getRandomValues(new Uint8Array(32));const token=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
      const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
      const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
      const {error}=await client.rpc("create_review_invite",{p_professional_id:professionalId,p_token_hash:hash,p_inquiry_id:inquiryId});
      if(error)throw error;
      const link=location.origin+location.pathname.replace(/admin\/?$/,"")+"avaliar.html?token="+encodeURIComponent(token);
      result.replaceChildren();const label=document.createElement("span");label.textContent="Convite criado (uso único, válido por 30 dias): ";const anchor=document.createElement("a");anchor.href=link;anchor.textContent="Abrir convite";anchor.target="_blank";anchor.rel="noopener noreferrer";const copy=document.createElement("button");copy.type="button";copy.className="ghost";copy.textContent="Copiar ligação";copy.addEventListener("click",()=>navigator.clipboard.writeText(link).then(()=>{copy.textContent="Copiado";}).catch(()=>{result.append(document.createTextNode(" · Copie a ligação da barra do navegador."));}));result.append(label,anchor,copy);
    }catch(error){result.textContent=error.message||"Não foi possível gerar o convite.";}
    finally{button.disabled=false;}
  });
  document.querySelector("#refresh-reviews")?.addEventListener("click",loadReviews);
  document.querySelector("#review-status-filter")?.addEventListener("change",renderReviews);
  document.querySelector("#refresh-customers")?.addEventListener("click",loadCustomers);

  const navIcons={"#overview":"ti ti-layout-dashboard","#professionals":"ti ti-users","#inquiries":"ti ti-inbox","#projects":"ti ti-building-community","#work-teams":"ti ti-users-group","#work-tasks":"ti ti-list-check","#team":"ti ti-shield-check","#reviews":"ti ti-star","#customers":"ti ti-address-book","#project-costs":"ti ti-calculator","#complaints":"ti ti-alert-triangle","#activity":"ti ti-activity","#operations":"ti ti-apps"};
  document.querySelectorAll(".admin-nav a[href^='#']").forEach(link=>{const icon=navIcons[link.getAttribute("href")];if(icon){const node=document.createElement("i");node.className=icon+" admin-nav-icon";node.setAttribute("aria-hidden","true");link.prepend(node);}});
  if(window.lucide?.createIcons)window.lucide.createIcons();
  client.auth.getSession().then(({data})=>checkAdmin(data.session));
  client.auth.onAuthStateChange((_event,session)=>checkAdmin(session));
})();

// Portefólio público: projectos publicados e respectivas galerias.
const publicProjects=document.querySelector("#public-projects-grid");
if(publicProjects&&db){
  db.from("projects").select("id,title,description,location,category,image_url,project_images(image_url,alt_text,sort_order)").eq("published",true).order("created_at",{ascending:false}).then(({data,error})=>{
    if(error){console.warn("Portefólio ATER:",error);return;}
    if(!data||!data.length){publicProjects.hidden=true;return;}
    publicProjects.replaceChildren();publicProjects.hidden=false;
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
    });
  });
}