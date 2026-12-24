const SUPABASE_URL="https://fgiblwnwmrhjvepbqedn.supabase.co";
const SUPABASE_KEY="sb_publishable_3Nu27oj6WnLG1CNsBLKiUg_jv6gePt-";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
function showLogin(message=""){ $("login-panel").hidden=false;$("dashboard").hidden=true;$("login-error").textContent=message;}
function showDashboard(){ $("login-panel").hidden=true;$("dashboard").hidden=false;}
async function verifySession(){
 const {data:{session}}=await db.auth.getSession();
 if(!session){showLogin();return;}
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user||user.app_metadata?.role!=="admin"){await db.auth.signOut();showLogin("Ce compte n'a pas le rôle administrateur LIVZOO.");return;}
 showDashboard();await loadDashboard();await loadDispatch();startOrderNotifications();
}
async function loadDashboard(){
 $("data-error").textContent="";
 const [orders,stores,tickets]=await Promise.all([
  db.from("orders").select("id,status,total_cents,created_at,store_id").order("created_at",{ascending:false}).limit(12),
  db.from("stores").select("id,name,status,city,accepts_orders").order("created_at",{ascending:false}).limit(30),
  db.from("support_tickets").select("id,status",{count:"exact",head:true}).in("status",["open","in_progress"])
 ]);
 if(orders.error||stores.error||tickets.error){$("data-error").textContent="Impossible de charger les données : "+(orders.error?.message||stores.error?.message||tickets.error?.message);return;}
 const [{count:orderCount,error:oc},{count:storeCount,error:sc},{count:pendingCount,error:pc}] = await Promise.all([
  db.from("orders").select("*",{count:"exact",head:true}),
  db.from("stores").select("*",{count:"exact",head:true}),
  db.from("orders").select("*",{count:"exact",head:true}).eq("status","pending")
 ]);
 if(oc||sc||pc){$("data-error").textContent="Les compteurs n'ont pas pu être chargés.";return;}
 $("orders-count").textContent=orderCount??0;$("stores-count").textContent=storeCount??0;$("pending-count").textContent=pendingCount??0;$("tickets-count").textContent=tickets.count??0;
 if(!orders.data.length){$("orders").innerHTML='<p class="muted">Aucune commande enregistrée pour le moment.</p>';}else{
  $("orders").innerHTML='<table><thead><tr><th>Référence</th><th>Statut</th><th>Total</th><th>Date</th><th>Action</th></tr></thead><tbody>'+orders.data.map(o=>'<tr><td>'+o.id.slice(0,8).toUpperCase()+'</td><td><select class="status-select" data-order="'+o.id+'" aria-label="Statut commande">'+["pending","accepted","preparing","ready","assigned","picked_up","delivering","delivered","cancelled","refunded","disputed"].map(v=>'<option value="'+v+'" '+(o.status===v?'selected':'')+'>'+v+'</option>').join("")+'</select></td><td>'+(o.total_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+'</td><td>'+new Date(o.created_at).toLocaleString("fr-FR")+'</td><td><button class="save-status" data-order="'+o.id+'">Enregistrer</button></td></tr>').join("")+'</tbody></table>';
 }
 const {data:applications,error:appError}=await db.from("merchant_applications").select("id,business_name,contact_name,email,phone,city,postal_code,business_type,status,created_at").order("created_at",{ascending:false}).limit(30);
 if(appError){$("applications").innerHTML='<p class="muted">Candidatures indisponibles : '+escapeHtml(appError.message)+'</p>';}else if(!applications.length){$("applications").innerHTML='<p class="muted">Aucune candidature reçue pour le moment.</p>';}else{$("applications").innerHTML=applications.map(a=>'<div class="store"><div><b>'+escapeHtml(a.business_name)+'</b><small>'+escapeHtml(a.contact_name)+' · '+escapeHtml(a.city)+' '+escapeHtml(a.postal_code)+' · '+escapeHtml(a.phone)+'</small><small>'+escapeHtml(a.email)+' · '+escapeHtml(a.business_type)+'</small></div><span class="status">'+escapeHtml(a.status)+'</span>'+(a.status==="pending"||a.status==="reviewing"?'<div class="application-actions"><button class="approve-application" data-application="'+a.id+'">Valider</button><button class="reject-application" data-application="'+a.id+'">Refuser</button></div>':"")+'</div>').join("");}
 if(!stores.data.length){$("stores").innerHTML='<p class="muted">Aucun commerçant enregistré. Les premiers partenaires pourront être ajoutés à l'ouverture du réseau.</p>';}else{
  $("stores").innerHTML=stores.data.map(s=>'<div class="store"><div><b>'+escapeHtml(s.name)+'</b><small>'+escapeHtml(s.city||"Ville non renseignée")+'</small></div><span class="status">'+s.status+(s.accepts_orders?" · commandes actives":s.status==="active"?" · catalogue public":" · non publié")+'</span>'+(s.status!=="active"?'<button class="publish-store" data-store="'+s.id+'">Publier le catalogue</button>':"")+(s.status==="active"?'<a class="store-share" href="./store.html?id='+encodeURIComponent(s.id)+'" target="_blank" rel="noopener">Ouvrir la boutique ↗</a>':"")+'</div>').join("");
 }
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("login-form").addEventListener("submit",async e=>{e.preventDefault();$("login-error").textContent="Connexion…";const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error){showLogin("Connexion impossible : "+error.message);return;}await verifySession();});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();showLogin("Session fermée.");});
$("refresh").addEventListener("click",async()=>{await loadDashboard();await loadDispatch();});
verifySession();
$("orders").addEventListener("click",async e=>{
 const button=e.target.closest(".save-status");if(!button)return;
 const id=button.dataset.order;const select=$("orders").querySelector('.status-select[data-order="'+id+'"]');
 button.disabled=true;button.textContent="…";
 const {error}=await db.from("orders").update({status:select.value,updated_at:new Date().toISOString()}).eq("id",id);
 button.disabled=false;button.textContent="Enregistrer";
 if(error){$("data-error").textContent="Modification refusée : "+error.message;return;}
 $("data-error").textContent="Statut de commande mis à jour.";await loadDashboard();
});
$("applications").addEventListener("click",async e=>{
 const button=e.target.closest(".approve-application,.reject-application");if(!button)return;
 const decision=button.classList.contains("approve-application")?"approved":"rejected";
 if(decision==="rejected"&&!confirm("Refuser cette candidature ?"))return;
 button.disabled=true;button.textContent="…";
 const {data,error}=await db.rpc("livzoo_review_merchant_application",{p_application_id:button.dataset.application,p_decision:decision});
 if(error){button.disabled=false;button.textContent=decision==="approved"?"Valider":"Refuser";$("data-error").textContent="Action impossible : "+error.message;return;}
 $("data-error").textContent=decision==="approved"?"Commerce validé. Boutique créée en attente d'activation.":"Candidature refusée.";
 await loadDashboard();
});
$("stores").addEventListener("click",async e=>{
 const button=e.target.closest(".publish-store");if(!button)return;
 if(!confirm("Publier le catalogue de ce commerce ? Les commandes resteront désactivées."))return;
 button.disabled=true;button.textContent="Publication…";
 const {error}=await db.from("stores").update({status:"active",accepts_orders:false}).eq("id",button.dataset.store);
 if(error){button.disabled=false;button.textContent="Publier le catalogue";$("data-error").textContent="Publication impossible : "+error.message;return;}
 $("data-error").textContent="Catalogue publié. La boutique est maintenant visible, sans ouverture des commandes.";
 await loadDashboard();
});


let knownOrderIds = null;
let notificationTimer = null;
async function loadDispatch(){
 const host=$("dispatch-list");if(!host)return;
 host.innerHTML='<p class="muted">Chargement des livraisons…</p>';
 const {data,error}=await db.from("delivery_tasks")
  .select("id,order_id,courier_id,status,orders(id,status,total_cents,delivery_address_snapshot,created_at,stores(name))")
  .in("status",["waiting","assigned"]).order("created_at",{ascending:false}).limit(50);
 if(error){host.textContent="Impossible de charger les livraisons : "+error.message;return;}
 const tasks=(data||[]).filter(t=>t.orders&&["ready","assigned"].includes(t.orders.status));
 if(!tasks.length){host.innerHTML='<div class="dispatch-empty"><strong>Aucune livraison à attribuer.</strong><span>Quand une commande sera prête, elle apparaîtra ici automatiquement.</span></div>';return;}
 host.innerHTML=tasks.map(t=>{
  const o=t.orders||{},a=o.delivery_address_snapshot||{};
  return '<article class="dispatch-card"><div class="dispatch-card-head"><div><strong>Commande #'+escapeHtml(o.id.slice(0,8).toUpperCase())+'</strong><small>'+escapeHtml(o.stores?.name||"Commerce LIVZOO")+' · '+new Date(o.created_at).toLocaleString("fr-FR")+'</small></div><span class="status">'+(t.status==="assigned"?"Attribuée":"À attribuer")+'</span></div><p class="dispatch-address">'+escapeHtml([a.recipient_name,a.street,a.postal_code,a.city].filter(Boolean).join(", ")||"Adresse non renseignée")+' · '+escapeHtml(a.phone||"")+'</p><div class="dispatch-bottom"><strong>'+((o.total_cents||0)/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+'</strong><span class="courier-current">'+(t.courier_id?"Livreur ID : "+escapeHtml(t.courier_id.slice(0,8)):"Aucun livreur")+'</span></div><div class="dispatch-actions"><button class="take-delivery" data-order="'+o.id+'">Je prends la livraison</button><label class="courier-assign">E-mail du livreur autorisé<input type="email" placeholder="livreur@exemple.fr" data-courier-email="'+o.id+'"></label><button class="assign-delivery" data-order="'+o.id+'">Attribuer</button></div></article>';
 }).join("");
}
async function assignDelivery(orderId,email,button){
 button.disabled=true;const original=button.textContent;button.textContent="Attribution…";
 const body={order_id:orderId};if(email)body.courier_email=email;
 const {data,error}=await db.functions.invoke("admin-delivery-action",{body});
 button.disabled=false;button.textContent=original;
 if(error||data?.error){$("dispatch-message").textContent="Attribution impossible : "+(data?.error||error?.message||"Erreur serveur.");return;}
 $("dispatch-message").textContent=email?"Livraison attribuée au livreur.":"Livraison attribuée à ton compte.";
 if(data?.warning)$("dispatch-message").textContent+=" "+data.warning;
 await loadDispatch();await loadDashboard();
}
$("dispatch-list")?.addEventListener("click",e=>{
 const take=e.target.closest(".take-delivery"),assign=e.target.closest(".assign-delivery");
 if(take){assignDelivery(take.dataset.order,"",take);return;}
 if(assign){const input=$("dispatch-list").querySelector('[data-courier-email="'+assign.dataset.order+'"]');const email=(input?.value||"").trim();if(!email){$("dispatch-message").textContent="Saisis l'e-mail du compte livreur.";return;}assignDelivery(assign.dataset.order,email,assign);}
});
$("dispatch-refresh")?.addEventListener("click",loadDispatch);
$("notifications-enable")?.addEventListener("click",async()=>{
 if(!("Notification" in window)){$("dispatch-message").textContent="Les notifications ne sont pas prises en charge par ce navigateur.";return;}
 const permission=await Notification.requestPermission();
 $("dispatch-message").textContent=permission==="granted"?"Alertes activées sur cet appareil.":"Autorisation de notification non accordée.";
});
async function checkNewOrders(initial=false){
 const {data,error}=await db.from("orders").select("id,status,created_at").order("created_at",{ascending:false}).limit(30);
 if(error||!data)return;
 const ids=new Set(data.map(o=>o.id));
 if(knownOrderIds&&!initial){
  const fresh=data.filter(o=>!knownOrderIds.has(o.id)&&o.status==="pending");
  if(fresh.length){
   if("Notification" in window&&Notification.permission==="granted"){
    new Notification("Nouvelle commande LIVZOO",{body:fresh.length===1?"Une nouvelle commande attend ta validation.":fresh.length+" nouvelles commandes attendent ta validation.",icon:"./assets/icon.svg",tag:"livzoo-new-orders"});
   }
   $("dispatch-message").textContent=fresh.length+" nouvelle(s) commande(s) reçue(s). Vérifie les commandes.";
   await loadDashboard();await loadDispatch();
  }
 }
 knownOrderIds=ids;
}
function startOrderNotifications(){
 if(notificationTimer)clearInterval(notificationTimer);
 checkNewOrders(true);
 notificationTimer=setInterval(()=>checkNewOrders(false),20000);
}
