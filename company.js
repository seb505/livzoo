const URL="https://fgiblwnwmrhjvepbqedn.supabase.co",KEY="sb_publishable_3Nu27oj6WnLG1CNsBLKiUg_jv6gePt-",OWNER="d8abb451-8fa4-459a-88fc-9393d9e5de6d";
const $=id=>document.getElementById(id);
if(!window.supabase?.createClient){const el=$("login-error");if(el)el.textContent="Le module de connexion Supabase n'a pas chargé. Recharge la page avec une connexion Internet.";throw new Error("Supabase JS SDK indisponible");}
const db=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const fmt=c=>(Number(c||0)/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
let rows=[];
function loginError(t){$("login-error").textContent=t;}
function showApp(){ $("login").hidden=true;$("app").hidden=false;$("logout").hidden=false;}
let guardPromise=null;
async function guard(){
 if(guardPromise)return guardPromise;
 guardPromise=(async()=>{
  const {data:{session},error:sessionError}=await db.auth.getSession();
  if(sessionError){loginError("Session indisponible : "+sessionError.message);$("login").hidden=false;$("app").hidden=true;return;}
  if(!session){$("login").hidden=false;$("app").hidden=true;return;}
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user){loginError("La session n'a pas pu être vérifiée : "+(error?.message||"utilisateur introuvable"));$("login").hidden=false;$("app").hidden=true;return;}
  if(user.id!==OWNER||user.app_metadata?.role!=="admin"){loginError("Le compte est connecté, mais n'a pas les droits du propriétaire LIVZOO.");$("login").hidden=false;$("app").hidden=true;return;}
  showApp();await Promise.all([loadLedger(),loadAnalytics()]);
 })();
 try{return await guardPromise;}catch(err){$("login").hidden=false;$("app").hidden=true;loginError("Vérification de session impossible : "+(err?.message||"erreur réseau. Recharge la page."));}finally{guardPromise=null;}
}
$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();const button=e.submitter||$("login-form").querySelector('button[type="submit"],button:not([type])');
 if(button){button.disabled=true;button.textContent="Connexion en cours…";}
 loginError("Connexion à Supabase…");
 try{
  const email=$("email").value.trim(),password=$("password").value;
  if(!email||!password)throw new Error("Renseigne ton adresse e-mail et ton mot de passe.");
  const {data,error}=await db.auth.signInWithPassword({email,password});
  if(error){loginError("Connexion refusée : "+(error.message||error.code||"vérifie l'adresse et le mot de passe."));return;}
  if(!data?.session){loginError("Supabase n'a pas retourné de session. Réessaie.");return;}
  loginError("Identifiants acceptés. Vérification des droits propriétaire…");
  await guard();
 }catch(err){loginError("Erreur de connexion : "+(err?.message||"réseau indisponible. Réessaie."));}
 finally{if(button){button.disabled=false;button.textContent="Accéder à mon espace ↗";}}
});
db.auth.onAuthStateChange((event,session)=>{
 if(event==="SIGNED_OUT"){ $("app").hidden=true;$("login").hidden=false; }
});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});
async function loadLedger(){
 $("ledger").innerHTML='<div class="loading">Actualisation des mouvements…</div>';
 const {data,error}=await db.from("company_ledger_entries").select("id,entry_type,category,description,amount_cents,source_type,created_at").order("created_at",{ascending:false}).limit(500);
 if(error){$("ledger").textContent="Journal indisponible : "+error.message;return;}
 rows=data||[];
 const ins=rows.filter(x=>x.entry_type==="income"),outs=rows.filter(x=>x.entry_type==="expense"),sum=a=>a.reduce((n,x)=>n+Number(x.amount_cents||0),0);
 $("balance").textContent=fmt(sum(ins)-sum(outs));$("income").textContent=fmt(sum(ins));$("expenses").textContent=fmt(sum(outs));$("entries").textContent=String(rows.length);
 $("income-count").textContent=ins.length+" mouvement(s)";$("expense-count").textContent=outs.length+" mouvement(s)";
 $("updated").textContent=new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
 $("today").textContent=new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 renderRows();
}

async function loadAnalytics(){
 const host=$("hour-chart");host.innerHTML='<div class="loading">Chargement des statistiques…</div>';
 const now=new Date(),minuteAgo=new Date(now.getTime()-60000),hourAgo=new Date(now.getTime()-3600000),dayStart=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const {data:views,error:viewError}=await db.from("livzoo_page_views").select("visitor_id,created_at,page_path").gte("created_at",dayStart.toISOString()).order("created_at",{ascending:false}).limit(10000);
 if(viewError){host.innerHTML='<div class="empty">Statistiques indisponibles : '+esc(viewError.message)+'</div>';return;}
 const v=views||[],at=t=>new Date(t).getTime(),minute=v.filter(x=>at(x.created_at)>=minuteAgo.getTime()),hour=v.filter(x=>at(x.created_at)>=hourAgo.getTime());
 $("visits-minute").textContent=minute.length;$("visits-hour").textContent=hour.length;$("visits-day").textContent=v.length;$("visitors-day").textContent=new Set(v.map(x=>x.visitor_id)).size;
 const {data:money,error:moneyError}=await db.from("company_ledger_entries").select("amount_cents,created_at").eq("entry_type","income").eq("category","client_payment").order("created_at",{ascending:false}).limit(10000);
 if(moneyError){$("revenue-total").textContent="Indisponible";$("revenue-today").textContent="Indisponible";}else{const m=money||[];$("revenue-total").textContent=fmt(m.reduce((n,x)=>n+Number(x.amount_cents||0),0));$("revenue-today").textContent=fmt(m.filter(x=>at(x.created_at)>=dayStart.getTime()).reduce((n,x)=>n+Number(x.amount_cents||0),0));}
 const buckets=[];for(let i=11;i>=0;i--){const start=new Date(now.getTime()-i*3600000);start.setMinutes(0,0,0);const end=new Date(start.getTime()+3600000);buckets.push({label:start.toLocaleTimeString("fr-FR",{hour:"2-digit"}),count:v.filter(x=>at(x.created_at)>=start.getTime()&&at(x.created_at)<end.getTime()).length});}
 const max=Math.max(1,...buckets.map(x=>x.count));
 host.innerHTML='<div class="bars">'+buckets.map(x=>'<div class="bar-col"><b>'+x.count+'</b><span style="height:'+Math.max(4,Math.round(x.count/max*100))+'%"></span><small>'+x.label+'</small></div>').join("")+'</div>';
 $("chart-updated").textContent="Actualisé à "+now.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("analytics-refresh")?.addEventListener("click",loadAnalytics);

function renderRows(){
 const q=$("filter").value.trim().toLocaleLowerCase("fr"),kind=$("kind").value;
 const list=rows.filter(x=>(kind==="all"||x.entry_type===kind)&&[x.description,x.category,x.source_type].join(" ").toLocaleLowerCase("fr").includes(q));
 if(!list.length){$("ledger").innerHTML='<div class="empty">Aucun mouvement ne correspond à cette recherche.</div>';return;}
 const names={client_payment:"Encaissement client",merchant_purchase:"Achat produit",merchant_payment:"Paiement commerçant",delivery_cost:"Frais de livraison",operating_cost:"Frais de fonctionnement",other:"Autre mouvement"};
 $("ledger").innerHTML=list.map(x=>'<article class="ledger-row"><div class="ledger-info"><b>'+esc(x.description)+'</b><small>'+esc(names[x.category]||x.category)+' · '+new Date(x.created_at).toLocaleString("fr-FR")+' · '+(x.source_type==="manual"?"Saisie manuelle":"Automatique")+'</small></div><strong class="ledger-amount '+(x.entry_type==="income"?"in":"out")+'">'+(x.entry_type==="income"?"+":"−")+fmt(x.amount_cents)+'</strong></article>').join("");
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("filter").addEventListener("input",renderRows);$("kind").addEventListener("change",renderRows);
$("refresh").addEventListener("click",loadLedger);$("journal-refresh").addEventListener("click",loadLedger);
$("entry-form").addEventListener("submit",async e=>{
 e.preventDefault();const {data:{user}}=await db.auth.getUser();if(!user||user.id!==OWNER){$("entry-message").textContent="Accès refusé.";return;}
 const cents=Math.round(Number($("amount").value)*100),description=$("description").value.trim();
 if(!Number.isSafeInteger(cents)||cents<=0||!description){$("entry-message").textContent="Vérifie le montant et le libellé.";return;}
 const button=e.submitter;button.disabled=true;button.textContent="Enregistrement…";
 const {error}=await db.from("company_ledger_entries").insert({entry_type:$("type").value,category:$("category").value,description,amount_cents:cents,source_type:"manual",created_by:user.id});
 button.disabled=false;button.innerHTML='Enregistrer dans le journal <span>↗</span>';
 if(error){$("entry-message").textContent="Enregistrement impossible : "+error.message;return;}
 $("entry-form").reset();$("entry-message").textContent="Mouvement ajouté au journal.";await loadLedger();
});
guard();
setInterval(()=>{if(!$("app").hidden)loadAnalytics();},60000);
