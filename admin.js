const SUPABASE_URL="https://fgiblwnwmrhjvepbqedn.supabase.co";
const SUPABASE_KEY="sb_publishable_3Nu27oj6WnLG1CNsBLKiUg_jv6gePt-";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const ADMIN_OWNER_ID="d8abb451-8fa4-459a-88fc-9393d9e5de6d";
const $=id=>document.getElementById(id);
function showLogin(message=""){ $("login-panel").hidden=false;$("dashboard").hidden=true;$("login-error").textContent=message;}
function showDashboard(){ $("login-panel").hidden=true;$("dashboard").hidden=false;}
async function verifySession(){
 try{
  let {data:{session},error:sessionError}=await db.auth.getSession();
  if(sessionError)throw new Error("Lecture de session impossible : "+sessionError.message);
  if(!session){showLogin();return;}
  let {data:{user},error}=await db.auth.getUser();
  if(error)throw new Error("Vérification du compte impossible : "+error.message);
  // Refresh once: Supabase JWT app_metadata can remain stale after an admin role update.
  if(user&&user.app_metadata?.role!=="admin"&&user.id!==ADMIN_OWNER_ID){
   const {data:refreshed,error:refreshError}=await db.auth.refreshSession();
   if(!refreshError&&refreshed?.session){
    const checked=await db.auth.getUser();
    user=checked.data?.user||user;
    error=checked.error;
   }
  }
  // The original owner account remains an explicit allowlisted administrator as a safe fallback.
  if(error||!user||(user.app_metadata?.role!=="admin"&&user.id!==ADMIN_OWNER_ID)){
   showLogin("Connexion réussie, mais les droits administrateur ne sont pas confirmés. Déconnecte-toi puis reconnecte-toi. Si le message persiste, contacte le support LIVZOO.");
   return;
  }
  showDashboard();await refreshCatalogueImportCount();await loadDashboard();await loadCompanyLedger();await loadCourierApplications();await loadDispatch();await loadPurchaseRequests();await loadPaymentStatus();await loadFeatureSuggestions();startOrderNotifications();
 }catch(err){showLogin(err?.message||"Impossible de vérifier la session. Réessaie.");}
}

async function loadCourierApplications(){
 const host=$("courier-applications-list");if(!host)return;
 host.innerHTML='<p class="muted">Chargement des candidatures livreur…</p>';
 const {data,error}=await db.from("courier_applications").select("user_id,siret,legal_name,status,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){host.innerHTML='<p class="error">Candidatures indisponibles : '+escapeHtml(error.message)+'</p>';return;}
 if(!data?.length){host.innerHTML='<p class="muted">Aucune candidature livreur pour le moment.</p>';return;}
 host.innerHTML=data.map(item=>'<article class="store"><div><b>'+escapeHtml(item.legal_name)+'</b><small>SIRET : '+escapeHtml(item.siret)+'</small><small>Compte : '+escapeHtml(item.user_id)+'</small><small>Reçue le '+new Date(item.created_at).toLocaleString("fr-FR")+' · '+escapeHtml(item.status)+'</small></div>'+(item.status==="pending"?'<div class="purchase-actions"><button type="button" class="courier-review-approve" data-user-id="'+escapeHtml(item.user_id)+'">Valider le SIRET et activer le rôle</button><button type="button" class="courier-review-reject" data-user-id="'+escapeHtml(item.user_id)+'">Refuser</button></div>':'')+'</article>').join("");
}
$("courier-applications-refresh")?.addEventListener("click",loadCourierApplications);
$("courier-applications-list")?.addEventListener("click",async event=>{
 const button=event.target.closest(".courier-review-approve,.courier-review-reject");if(!button)return;
 const decision=button.classList.contains("courier-review-approve")?"approve":"reject";
 const promptText=decision==="approve"?"Confirmer que le SIRET et l’activité ont été vérifiés ? Le rôle livreur sera activé.":"Confirmer le refus de cette candidature ?";
 if(!confirm(promptText))return;
 button.disabled=true;button.textContent="Traitement…";
 const {data,error}=await db.functions.invoke("review-courier-application",{body:{user_id:button.dataset.userId,decision}});
 if(error||!data?.ok){button.disabled=false;button.textContent=decision==="approve"?"Réessayer la validation":"Réessayer le refus";$("data-error").textContent=data?.error||error?.message||"Traitement impossible.";return;}
 $("data-error").textContent=decision==="approve"?"Candidature validée. Le livreur devra se reconnecter pour accéder aux missions.":"Candidature refusée.";
 await loadCourierApplications();
});
async function loadPurchaseRequests(){
 const host=$("purchase-requests");if(!host)return;
 host.innerHTML='<p class="muted">Chargement des demandes…</p>';
 const {data,error}=await db.from("purchase_requests").select("id,customer_id,requested_store_name,requested_store_address,item_name,item_details,quantity,customer_budget_cents,status,quoted_product_price_cents,platform_commission_cents,service_fee_cents,delivery_fee_cents,total_cents,payment_status,purchased_total_cents,refund_amount_cents,refund_status,stripe_refund_id,receipt_ocr_status,receipt_ocr_result,receipt_merchant,receipt_total_cents,receipt_confidence,receipt_storage_path,delivery_address_snapshot,created_at").order("created_at",{ascending:false}).limit(50);
 if(error){host.textContent="Demandes indisponibles : "+error.message;return;}
 if(!data?.length){host.innerHTML='<p class="muted">Aucune demande reçue.</p>';return;}
 host.innerHTML=data.map(r=>{
  const budget=r.customer_budget_cents==null?"non précisé":(r.customer_budget_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
  const address=[r.delivery_address_snapshot?.recipient_name,r.delivery_address_snapshot?.street,r.delivery_address_snapshot?.postal_code,r.delivery_address_snapshot?.city,r.delivery_address_snapshot?.phone].filter(Boolean).join(", ");
  let actions="";
  if(r.status==="submitted"||r.status==="checking") actions='<div class="purchase-actions"><label>Prix réel du produit (€)<input type="number" min="0.01" step="0.01" data-quote="'+r.id+'" placeholder="Ex. 18,50"></label><button class="send-purchase-quote" data-id="'+r.id+'">Envoyer le devis</button><button class="mark-unavailable" data-id="'+r.id+'">Indisponible</button></div>';
  else if(r.payment_status==="paid"&&(r.status==="quoted"||r.status==="paid")) actions='<div class="purchase-actions"><button class="purchase-start" data-id="'+r.id+'">Préparer l’achat</button></div>';
  else if(r.payment_status==="paid"&&r.status==="purchasing") actions='<div class="purchase-actions receipt-actions"><label>Photo du ticket<input type="file" accept="image/*" capture="environment" data-receipt="'+r.id+'"></label><button class="purchase-scan" data-id="'+r.id+'">Joindre la photo du ticket</button><label>Montant des produits (€)<input type="number" min="0.01" step="0.01" data-actual="'+r.id+'" value="'+(r.receipt_total_cents!=null?(r.receipt_total_cents/100).toFixed(2):"")+'" placeholder="Montant lu"></label><button class="purchase-dispatch" data-id="'+r.id+'">Valider le ticket + rembourser si nécessaire</button></div>';
  else if(r.payment_status==="paid"&&r.status==="ready_for_delivery") actions='<div class="purchase-actions"><label>E-mail du livreur<input type="email" data-courier-email="'+r.id+'" placeholder="livreur@exemple.fr"></label><button class="purchase-assign" data-id="'+r.id+'">Attribuer le livreur GPS</button><button class="purchase-delivered" data-id="'+r.id+'">Confirmer la livraison</button></div>';
  const quote=r.quoted_product_price_cents!=null?'<small class="purchase-total">Devis : '+(r.total_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+' · Paiement : '+escapeHtml(r.payment_status)+'</small>':"";
  const actual=r.purchased_total_cents!=null?'<small>Achat réel : '+(r.purchased_total_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+' · Différence remboursée : '+(Number(r.refund_amount_cents||0)/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+' · Remboursement : '+escapeHtml(r.refund_status||"à traiter")+'</small>':"";
  const receiptInfo=r.receipt_storage_path?'<small class="receipt-state">Ticket caisse : photo enregistrée en privé · validation manuelle requise</small>':"";return '<article class="store purchase-request"><div><b>'+escapeHtml(r.item_name)+' × '+r.quantity+'</b><small>'+escapeHtml(r.requested_store_name)+' · '+escapeHtml(r.requested_store_address||"Adresse non précisée")+'</small><small>'+escapeHtml(r.item_details||"Sans précision")+' · Budget max : '+budget+'</small><small>Livrer à : '+escapeHtml(address)+'</small><small>Reçue le '+new Date(r.created_at).toLocaleString("fr-FR")+' · '+escapeHtml(r.status)+'</small>'+quote+actual+receiptInfo+'</div>'+actions+'</article>';
 }).join("");
}
$("purchase-refresh")?.addEventListener("click",loadPurchaseRequests);
$("purchase-requests")?.addEventListener("click",async e=>{
 const quote=e.target.closest(".send-purchase-quote"),unavailable=e.target.closest(".mark-unavailable"),start=e.target.closest(".purchase-start"),scan=e.target.closest(".purchase-scan"),dispatch=e.target.closest(".purchase-dispatch"),delivered=e.target.closest(".purchase-delivered"),assign=e.target.closest(".purchase-assign");if(!quote&&!unavailable&&!start&&!scan&&!dispatch&&!delivered&&!assign)return;
 const action=quote||unavailable||start||scan||dispatch||delivered||assign;const id=action.dataset.id;action.disabled=true;
 let patch;
 if(assign){const email=$("purchase-requests").querySelector('[data-courier-email="'+id+'"]')?.value.trim();const {data,error}=await db.functions.invoke("purchase-delivery-location",{body:{action:"assign",request_id:id,courier_email:email}});if(error||!data?.ok){action.disabled=false;$("data-error").textContent=data?.error||error?.message||"Attribution impossible.";return;} $("data-error").textContent="Livreur attribué. Il peut ouvrir son espace livreur sur son téléphone et activer le GPS.";await loadPurchaseRequests();return;}
 if(unavailable){if(!confirm("Confirmer que le produit est indisponible ?")){action.disabled=false;return}patch={status:"unavailable"};}
 else if(start){if(!confirm("Le paiement est confirmé. Démarrer la préparation de l’achat ?")){action.disabled=false;return}patch={status:"purchasing"};}
 else if(scan){
  const fileInput=$("purchase-requests").querySelector('[data-receipt="'+id+'"]'),file=fileInput?.files?.[0];
  if(!file){action.disabled=false;$("data-error").textContent="Prends une photo du ticket avec le bouton prévu, puis relance l’analyse.";return;}
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024){action.disabled=false;$("data-error").textContent="Format accepté : JPG, PNG ou WEBP, jusqu’à 10 Mo.";return;}
  action.textContent="Envoi du ticket…";
  try{
   const bytes=await file.arrayBuffer(),digest=await crypto.subtle.digest("SHA-256",bytes),hash=Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("");
   const {data:duplicate,error:dupError}=await db.from("purchase_requests").select("id").eq("receipt_sha256",hash).neq("id",id).limit(1);
   if(dupError)throw new Error("Vérification anti-doublon impossible : "+dupError.message);
   if(duplicate?.length)throw new Error("Ce ticket a déjà été utilisé pour une autre demande LIVZOO.");
   const path=id+"/"+Date.now()+"-"+hash.slice(0,12)+"."+({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type]);
   const {error:uploadError}=await db.storage.from("livzoo-receipts").upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError)throw new Error("Envoi du ticket impossible : "+uploadError.message);
   const {error:saveError}=await db.from("purchase_requests").update({receipt_storage_path:path,receipt_url:null,receipt_sha256:hash,receipt_ocr_status:"uploaded",receipt_review_status:"not_reviewed",receipt_ocr_result:null,receipt_merchant:null,receipt_date:null,receipt_total_cents:null,receipt_currency:null,receipt_confidence:null}).eq("id",id);
   if(saveError)throw new Error("Ticket envoyé mais référence non enregistrée : "+saveError.message);
   $("data-error").textContent="Ticket envoyé et enregistré en privé. Il sera accessible au client après ta validation manuelle. Vérifie le montant sur la photo puis valide l’achat.";
   await loadPurchaseRequests();return;
   }
   const amountInput=$("purchase-requests").querySelector('[data-actual="'+id+'"]');
   if(data.total_amount_cents&&amountInput)amountInput.value=(data.total_amount_cents/100).toFixed(2);
   $("data-error").textContent=data.message+(data.merchant?" Commerce lu : "+data.merchant+".":"")+(data.total_amount_cents?" Total lu : "+(data.total_amount_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+".":"");
   await loadPurchaseRequests();
  }catch(err){action.disabled=false;action.textContent="Joindre la photo du ticket";$("data-error").textContent=err?.message||"Erreur pendant l’envoi du ticket.";}
  return;
 }
 else if(dispatch){const input=$("purchase-requests").querySelector('[data-actual="'+id+'"]'),amount=Number(input?.value);if(!Number.isFinite(amount)||amount<=0||amount>10000){action.disabled=false;$("data-error").textContent="Saisis le montant réellement payé sur le ticket.";return}if(!confirm("Confirmer le ticket à "+amount.toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+" ? LIVZOO calculera et demandera à Stripe le remboursement de la différence sur le prix des produits.")){action.disabled=false;return}action.textContent="Calcul et remboursement…";const {data,error}=await db.functions.invoke("finalize-purchase-request",{body:{request_id:id,actual_total_cents:Math.round(amount*100)}});if(error||!data?.ok){action.disabled=false;action.textContent="Valider le ticket + rembourser si nécessaire";$("data-error").textContent=data?.error||error?.message||"Le remboursement n’a pas été confirmé. Vérifie Stripe avant toute nouvelle tentative.";return}$("data-error").textContent=data.refund_amount_cents>0?"Ticket enregistré. Remboursement "+(data.refund_amount_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+" · Statut Stripe : "+data.refund_status+".":"Ticket enregistré. Aucun remboursement nécessaire, car le montant correspond au devis.";await loadPurchaseRequests();return;}
 else if(delivered){if(!confirm("Confirmer que le client a bien reçu sa commande ?")){action.disabled=false;return}patch={status:"delivered"};}
 else{const input=$("purchase-requests").querySelector('[data-quote="'+id+'"]'),amount=Number(input?.value);if(!Number.isFinite(amount)||amount<=0||amount>10000){action.disabled=false;$("data-error").textContent="Saisis un prix réel valide.";return}patch={quoted_product_price_cents:Math.round(amount*100),status:"quoted",quote_expires_at:new Date(Date.now()+24*60*60*1000).toISOString()};}
 const {error}=await db.from("purchase_requests").update(patch).eq("id",id);
 if(error){action.disabled=false;$("data-error").textContent="Mise à jour impossible : "+error.message;return}
 $("data-error").textContent=unavailable?"Demande marquée indisponible.":start?"Achat placé en préparation.":dispatch?"Achat réel enregistré, livraison démarrée.":delivered?"Livraison confirmée.":"Devis calculé automatiquement avec 10 % de commission LIVZOO, frais de service et livraison.";
 await loadPurchaseRequests();
});

async function loadPaymentStatus(){
 const state=$("payment-state"),detail=$("payment-detail");
 if(!state||!detail)return;
 state.textContent="Vérification…";
 const {data,error}=await db.rpc("livzoo_get_checkout_settings");
 if(error){state.textContent="Indisponible";state.classList.add("payment-off");detail.textContent="Impossible de lire la configuration de paiement. Aucun paiement ne doit être considéré comme activé.";return;}
 const settings=Array.isArray(data)?data[0]:data;
 const enabled=!!settings?.online_payment_enabled;
 state.textContent=enabled?"Activé côté LIVZOO":"Désactivé";
 state.classList.toggle("payment-on",enabled);state.classList.toggle("payment-off",!enabled);
 detail.textContent=enabled
  ?"Le paramètre de paiement est activé. Vérifie que la clé Stripe live, le webhook live et le compte bancaire de versement sont opérationnels avant toute commande réelle."
  :"Les paiements en ligne sont actuellement désactivés. Les clients ne peuvent pas encore payer sur LIVZOO. Le parcours de devis est prêt, mais le raccordement Stripe réel reste à effectuer.";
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
  $("orders").innerHTML='<table><thead><tr><th>Référence</th><th>Statut</th><th>Total</th><th>Date</th><th>Action</th></tr></thead><tbody>'+orders.data.map(o=>'<tr><td>'+o.id.slice(0,8).toUpperCase()+'</td><td><select class="status-select" data-order="'+o.id+'" data-previous="'+o.status+'" aria-label="Statut commande">'+["pending","accepted","preparing","ready","assigned","picked_up","delivering","delivered","cancelled","refunded","disputed"].map(v=>'<option value="'+v+'" '+(o.status===v?'selected':'')+'>'+v+'</option>').join("")+'</select></td><td>'+(o.total_cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"})+'</td><td>'+new Date(o.created_at).toLocaleString("fr-FR")+'</td><td><button class="save-status" data-order="'+o.id+'">Enregistrer</button></td></tr>').join("")+'</tbody></table>';
 }
 const {data:applications,error:appError}=await db.from("merchant_applications").select("id,business_name,contact_name,email,phone,city,postal_code,business_type,status,created_at").order("created_at",{ascending:false}).limit(30);
 if(appError){$("applications").innerHTML='<p class="muted">Candidatures indisponibles : '+escapeHtml(appError.message)+'</p>';}else if(!applications.length){$("applications").innerHTML='<p class="muted">Aucune candidature reçue pour le moment.</p>';}else{$("applications").innerHTML=applications.map(a=>'<div class="store"><div><b>'+escapeHtml(a.business_name)+'</b><small>'+escapeHtml(a.contact_name)+' · '+escapeHtml(a.city)+' '+escapeHtml(a.postal_code)+' · '+escapeHtml(a.phone)+'</small><small>'+escapeHtml(a.email)+' · '+escapeHtml(a.business_type)+'</small></div><span class="status">'+escapeHtml(a.status)+'</span>'+(a.status==="pending"||a.status==="reviewing"?'<div class="application-actions"><button class="approve-application" data-application="'+a.id+'">Valider</button><button class="reject-application" data-application="'+a.id+'">Refuser</button></div>':"")+'</div>').join("");}
 if(!stores.data.length){$("stores").innerHTML='<p class="muted">Aucun commerçant enregistré. Les premiers partenaires pourront être ajoutés à l’ouverture du réseau.</p>';}else{
  $("stores").innerHTML=stores.data.map(s=>'<div class="store"><div><b>'+escapeHtml(s.name)+'</b><small>'+escapeHtml(s.city||"Ville non renseignée")+'</small></div><span class="status">'+s.status+(s.accepts_orders?" · commandes actives":s.status==="active"?" · catalogue public":" · non publié")+'</span>'+(s.status!=="active"?'<button class="publish-store" data-store="'+s.id+'">Publier le catalogue</button>':"")+(s.status==="active"?'<a class="store-share" href="./store.html?id='+encodeURIComponent(s.id)+'" target="_blank" rel="noopener">Ouvrir la boutique ↗</a>':"")+'</div>').join("");
 }
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("login-form").addEventListener("submit",async e=>{e.preventDefault();const button=$("login-form").querySelector('button[type="submit"]');button.disabled=true;button.textContent="Connexion…";$("login-error").textContent="Vérification des identifiants…";try{const {data,error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error){showLogin("Connexion impossible : "+error.message);return;}if(!data?.session){showLogin("Supabase n'a pas renvoyé de session. Réessaie.");return;}await verifySession();}catch(err){showLogin("Erreur de connexion : "+(err?.message||"erreur inconnue"));}finally{button.disabled=false;button.textContent="Se connecter";}});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();showLogin("Session fermée.");});
$("refresh").addEventListener("click",async()=>{await loadDashboard();await loadDispatch();});
verifySession();
$("orders").addEventListener("click",async e=>{
 const button=e.target.closest(".save-status");if(!button)return;
 const id=button.dataset.order;const select=$("orders").querySelector('.status-select[data-order="'+id+'"]');
 button.disabled=true;button.textContent="…";
 const {data:{user:actor}}=await db.auth.getUser();const previous=select.dataset.previous||"";const {error}=await db.from("orders").update({status:select.value,updated_at:new Date().toISOString()}).eq("id",id);if(!error&&previous!==select.value){const labels={pending:"Commande reçue",accepted:"Commande acceptée",preparing:"Préparation en cours",ready:"Commande prête",assigned:"Livreur attribué",picked_up:"Commande récupérée",delivering:"Livraison en cours",delivered:"Commande livrée",cancelled:"Commande annulée",refunded:"Commande remboursée",disputed:"Commande en litige"};const {error:eventError}=await db.from("order_events").insert({order_id:id,actor_id:actor?.id||null,event_type:"admin_"+select.value,message:labels[select.value]||("Statut mis à jour : "+select.value)});if(eventError)$("data-error").textContent="Statut mis à jour, mais historique indisponible : "+eventError.message;}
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



async function loadFeatureSuggestions(){
 const host=$("feature-suggestions");if(!host)return;
 host.innerHTML='<p class="muted">Chargement des idées…</p>';
 const {data,error}=await db.from("feature_suggestions").select("id,category,title,description,status,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){host.textContent="Impossible de charger les idées : "+error.message;return;}
 if(!data?.length){host.innerHTML='<p class="muted">Aucune idée reçue pour le moment.</p>';return;}
 const labels={idea:"Nouvelle idée",improvement:"Amélioration",bug:"Bug",other:"Autre"};
 const statuses={new:"Nouvelle",under_review:"À étudier",planned:"Planifiée",in_progress:"En cours",done:"Terminée",declined:"Non retenue"};
 host.innerHTML=data.map(s=>'<article class="store"><div><b>'+escapeHtml(s.title)+'</b><small>'+escapeHtml(labels[s.category]||s.category)+' · '+new Date(s.created_at).toLocaleString("fr-FR")+'</small><p>'+escapeHtml(s.description)+'</p></div><div><select class="status-select idea-status" data-id="'+s.id+'">'+Object.entries(statuses).map(([v,l])=>'<option value="'+v+'" '+(s.status===v?'selected':'')+'>'+l+'</option>').join("")+'</select><button class="save-status save-idea-status" data-id="'+s.id+'" type="button">Enregistrer</button></div></article>').join("");
}
$("ideas-refresh")?.addEventListener("click",loadFeatureSuggestions);
$("feature-suggestions")?.addEventListener("click",async e=>{
 const button=e.target.closest(".save-idea-status");if(!button)return;
 const select=$("feature-suggestions").querySelector('.idea-status[data-id="'+button.dataset.id+'"]');if(!select)return;
 button.disabled=true;
 const {error}=await db.from("feature_suggestions").update({status:select.value,updated_at:new Date().toISOString()}).eq("id",button.dataset.id);
 button.disabled=false;
 $("data-error").textContent=error?"Mise à jour impossible : "+error.message:"Statut de la suggestion mis à jour.";
 if(!error)await loadFeatureSuggestions();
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
const LIVZOO_VAPID_PUBLIC_KEY="BN4KqrfhjYRgSdtPXieMdzmFIXunvZIeSv9k8X2oSjIP649xaSWO81GDnaYNR775IUlf5eekntRUjGKxmHKrGw4";
function base64UrlToUint8Array(value){const padding="=".repeat((4-value.length%4)%4);const base=(value+padding).replace(/-/g,"+").replace(/_/g,"/");const raw=atob(base);return Uint8Array.from(raw,c=>c.charCodeAt(0));}
$("notifications-enable")?.addEventListener("click",async()=>{
 const button=$("notifications-enable");button.disabled=true;button.textContent="Activation…";
 try{
  if(!("Notification" in window)||!("serviceWorker" in navigator)||!("PushManager" in window))throw new Error("Les notifications push ne sont pas prises en charge par ce navigateur.");
  const permission=await Notification.requestPermission();if(permission!=="granted")throw new Error("Autorise les notifications LIVZOO dans les paramètres de ton téléphone.");
  const registration=await navigator.serviceWorker.register("./sw.js");await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64UrlToUint8Array(LIVZOO_VAPID_PUBLIC_KEY)});
  const {data,error}=await db.functions.invoke("register-push-subscription",{body:subscription.toJSON()});
  if(error||data?.error)throw new Error(data?.error||error?.message||"Impossible d’enregistrer ce téléphone.");
  $("dispatch-message").textContent="Notifications push activées sur ce téléphone. Tu recevras une alerte à chaque nouvelle demande d’achat.";
  button.textContent="Alertes activées ✓";
 }catch(error){$("dispatch-message").textContent=error.message||"Activation des alertes impossible.";button.textContent="Réessayer l’activation";}
 finally{button.disabled=false;}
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
 const {data:requests}=await db.from("purchase_requests").select("id,status,item_name,requested_store_name,quantity").order("created_at",{ascending:false}).limit(50);
 if(requests){
  const requestIds=new Set(requests.map(r=>r.id));
  if(knownPurchaseRequestIds&&!initial){
   const freshRequests=requests.filter(r=>!knownPurchaseRequestIds.has(r.id)&&["submitted","checking","pending"].includes(String(r.status).toLowerCase()));
   if(freshRequests.length){
    if("Notification" in window&&Notification.permission==="granted"){
     freshRequests.forEach(r=>new Notification("Nouvelle demande LIVZOO",{body:r.item_name+" × "+r.quantity+" · "+r.requested_store_name,icon:"./assets/icon.svg",tag:"livzoo-request-"+r.id,renotify:true}));
    }
    $("dispatch-message").textContent=freshRequests.length+" nouvelle(s) demande(s) d’achat reçue(s).";
    await loadPurchaseRequests();
   }
  }
  knownPurchaseRequestIds=requestIds;
 }
}
let knownPurchaseRequestIds=null;
function startOrderNotifications(){
 if(notificationTimer)clearInterval(notificationTimer);
 checkNewOrders(true);
 notificationTimer=setInterval(()=>checkNewOrders(false),20000);
}

const COMPANY_OWNER_ID=ADMIN_OWNER_ID;
const euro=c=>(Number(c||0)/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
async function loadCompanyLedger(){
 const host=$("company-ledger-list");if(!host)return;
 host.innerHTML='<p class="muted">Chargement du journal…</p>';
 const {data:{user}}=await db.auth.getUser();
 if(!user||user.id!==COMPANY_OWNER_ID){host.textContent="Accès réservé au propriétaire du compte entreprise.";return;}
 const {data,error}=await db.from("company_ledger_entries").select("id,entry_type,category,description,amount_cents,source_type,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){host.textContent="Journal indisponible : "+error.message;return;}
 const income=(data||[]).filter(x=>x.entry_type==="income").reduce((s,x)=>s+Number(x.amount_cents),0);
 const expenses=(data||[]).filter(x=>x.entry_type==="expense").reduce((s,x)=>s+Number(x.amount_cents),0);
 $("company-income").textContent=euro(income);$("company-expenses").textContent=euro(expenses);$("company-balance").textContent=euro(income-expenses);
 if(!data?.length){host.innerHTML='<p class="muted">Aucun mouvement enregistré. Les paiements confirmés apparaîtront ici.</p>';return;}
 host.innerHTML=data.map(x=>'<article class="company-ledger-row"><div><b>'+escapeHtml(x.description)+'</b><small>'+escapeHtml(x.category)+' · '+new Date(x.created_at).toLocaleString("fr-FR")+(x.source_type==="manual"?" · Saisie manuelle":" · Automatique")+'</small></div><strong class="'+(x.entry_type==="income"?"ledger-income":"ledger-expense")+'">'+(x.entry_type==="income"?"+":"−")+euro(x.amount_cents)+'</strong></article>').join("");
}
$("company-entry-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const msg=$("company-entry-message"),amount=Math.round(Number($("company-entry-amount").value)*100),description=$("company-entry-description").value.trim();
 const {data:{user}}=await db.auth.getUser();
 if(!user||user.id!==COMPANY_OWNER_ID){msg.textContent="Accès refusé.";return;}
 if(!Number.isSafeInteger(amount)||amount<=0||!description){msg.textContent="Vérifie le montant et le libellé.";return;}
 const {error}=await db.from("company_ledger_entries").insert({entry_type:$("company-entry-type").value,category:$("company-entry-category").value,description,amount_cents:amount,source_type:"manual",created_by:user.id});
 if(error){msg.textContent="Enregistrement impossible : "+error.message;return;}
 $("company-entry-form").reset();msg.textContent="Mouvement ajouté au journal.";await loadCompanyLedger();
});
$("company-ledger-refresh")?.addEventListener("click",loadCompanyLedger);

async function importCatalogueToTarget(){
 const button=$("catalogue-import-start"),status=$("catalogue-import-status"),count=$("catalogue-import-count");
 if(!button||button.disabled)return;
 const target=20000,progressKey="livzoo_catalogue_import_next_page_v2";
 if(!confirm("Lancer ou reprendre l’import Open Food Facts jusqu’à 20 000 références ? Les prix de vente LIVZOO ne seront pas inventés ni activés automatiquement."))return;
 button.disabled=true;button.textContent="Import en cours…";
 let page=Math.max(1,Number(localStorage.getItem(progressKey))||1),total=0,rounds=0;
 try{
  const initial=await db.from("catalog_products").select("id",{count:"exact",head:true}).eq("dataset_key","openfoodfacts_odbl");
  if(initial.error)throw new Error("Comptage du catalogue impossible : "+initial.error.message);
  total=Number(initial.count)||0;
  count.textContent=total.toLocaleString("fr-FR")+" / "+target.toLocaleString("fr-FR");
  while(total<target&&rounds<30){
   status.textContent="Import des pages "+page+" à "+(page+9)+"…";
   const {data,error}=await db.functions.invoke("import-catalogue-products",{body:{start_page:page,pages:10}});
   if(error)throw new Error(error.message||"Erreur d’import");
   if(data?.errors?.length)throw new Error(data.errors.join(" · "));
   total=Number(data?.total_catalogue_products)||total;
   count.textContent=total.toLocaleString("fr-FR")+" / "+target.toLocaleString("fr-FR");
   status.textContent=(Number(data.records_fetched)||0).toLocaleString("fr-FR")+" fiches parcourues, "+(Number(data.upserted_rows)||0).toLocaleString("fr-FR")+" références ajoutées. Total source : "+total.toLocaleString("fr-FR")+".";
   if(!data.records_fetched)break;
   page+=10;localStorage.setItem(progressKey,String(page));rounds++;
   if(data.records_fetched<1000)break;
  }
  status.textContent=total>=target?"Objectif atteint : "+total.toLocaleString("fr-FR")+" références Open Food Facts.":"Import suspendu à "+total.toLocaleString("fr-FR")+" références. La progression de page est conservée pour reprendre sans recommencer depuis le début.";
 }catch(e){status.textContent="Import interrompu : "+(e?.message||"Erreur inconnue")+". La page de reprise est conservée.";}
 finally{button.disabled=false;button.textContent="Reprendre l’import vers 20 000 produits";}
}
$("catalogue-import-start")?.addEventListener("click",importCatalogueToTarget);
async function refreshCatalogueImportCount(){
 const count=$("catalogue-import-count");if(!count)return;
 const {count:total,error}=await db.from("catalog_products").select("id",{count:"exact",head:true}).eq("dataset_key","openfoodfacts_odbl");
 if(error){count.textContent="Comptage indisponible";return;}
 count.textContent=(total||0).toLocaleString("fr-FR")+" / 20 000";
}
