const SUPABASE_URL="https://fgiblwnwmrhjvepbqedn.supabase.co",SUPABASE_KEY="sb_publishable_3Nu27oj6WnLG1CNsBLKiUg_jv6gePt-";const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);const $=id=>document.getElementById(id);let user=null,store=null;
const money=n=>(n/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderStripeState(){
 const ready=!!store?.stripe_charges_enabled&&!!store?.stripe_payouts_enabled;
 $("stripe-state").textContent=ready?"Compte vérifié":"À configurer";
 $("stripe-message").textContent=ready
  ?"Votre compte Stripe est configuré. Les paiements LIVZOO restent en test jusqu'à validation de la plateforme."
  :store?.stripe_account_id
   ?"Votre dossier Stripe est créé. Terminez ou actualisez la vérification pour activer les versements."
   :"Connectez votre compte Stripe pour préparer la réception des versements. Aucun paiement réel ne sera activé ici.";
 $("stripe-onboard").textContent=store?.stripe_account_id?"Continuer la configuration Stripe":"Configurer mes versements";
}
$("stripe-onboard").addEventListener("click",async()=>{
 const button=$("stripe-onboard");
 button.disabled=true;button.textContent="Connexion à Stripe…";
 try{
  const {data,error}=await db.functions.invoke("merchant-stripe-onboarding",{body:{}});
  if(error||data?.error)throw new Error(data?.error||error.message||"Erreur Stripe.");
  if(!data?.url)throw new Error("Stripe n'a pas retourné de lien d'inscription.");
  location.href=data.url;
 }catch(error){
  $("stripe-message").textContent=error.message||"Impossible d'ouvrir Stripe.";
  button.disabled=false;renderStripeState();
 }
});
async function boot(){const {data:{user:u}}=await db.auth.getUser();user=u;if(!user){$("auth-panel").hidden=false;$("merchant-dashboard").hidden=true;return;}const {data,error}=await db.from("stores").select("id,name,description,phone,email,street,postal_code,city,business_type,opening_hours,status,accepts_orders,stripe_account_id,stripe_onboarding_status,stripe_charges_enabled,stripe_payouts_enabled,stripe_details_submitted").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(error){$("auth-message").textContent="Erreur de chargement : "+error.message;return;}if(!data){$("auth-panel").hidden=false;$("merchant-dashboard").hidden=true;$("auth-message").textContent="Aucune boutique n'est encore associée à ce compte. Créez votre boutique depuis l'espace partenaire.";return;}store=data;
 if(store.stripe_account_id){
  const {data:stripeData}=await db.functions.invoke("merchant-stripe-onboarding",{body:{action:"status"}});
  if(stripeData&&!stripeData.error){
   store.stripe_charges_enabled=!!stripeData.charges_enabled;
   store.stripe_payouts_enabled=!!stripeData.payouts_enabled;
   store.stripe_details_submitted=!!stripeData.details_submitted;
   store.stripe_onboarding_status=stripeData.status||store.stripe_onboarding_status;
  }
 }
 renderStripeState();$("auth-panel").hidden=true;$("merchant-dashboard").hidden=false;$("store-name").textContent=store.name;$("store-edit-name").value=store.name||"";$("store-edit-type").value=store.business_type||"";$("store-edit-description").value=store.description||"";$("store-edit-phone").value=store.phone||"";$("store-edit-email").value=store.email||"";$("store-edit-street").value=store.street||"";$("store-edit-postal").value=store.postal_code||"";$("store-edit-city").value=store.city||"";$("store-edit-hours").value=store.opening_hours||"";$("store-state").textContent=(store.city||"")+(store.accepts_orders?" · Commandes activées":" · Boutique non ouverte");$("store-warning").hidden=store.status==="active"&&store.accepts_orders;await loadCategories();await loadProducts();await loadOrders();}
const orderLabels={pending:"Nouvelle",accepted:"Acceptée",preparing:"En préparation",ready:"Prête",assigned:"Livreur assigné",picked_up:"Récupérée",delivering:"En livraison",delivered:"Livrée",cancelled:"Refusée",refunded:"Remboursée",disputed:"Litige"};
async function loadOrders(){
 const host=$("order-list");host.innerHTML='<p class="muted">Chargement…</p>';
 const {data,error}=await db.from("orders").select("id,status,subtotal_cents,delivery_fee_cents,service_fee_cents,total_cents,delivery_address_snapshot,customer_note,created_at,payment_method,payment_status,order_items(product_name_snapshot,quantity,unit_price_cents,line_total_cents)").eq("store_id",store.id).order("created_at",{ascending:false}).limit(50);
 if(error){host.textContent="Impossible de charger les commandes : "+error.message;return;}
 if(!data.length){host.innerHTML='<div class="empty-orders"><strong>Aucune commande pour le moment.</strong><p>Les nouvelles commandes apparaîtront ici dès que le paiement et l’ouverture des commandes seront activés.</p></div>';return;}
 host.innerHTML=data.map(o=>{
  const address=o.delivery_address_snapshot||{};
  const items=(o.order_items||[]).map(i=>'<li>'+esc(i.quantity)+' × '+esc(i.product_name_snapshot)+' <span>'+money(i.line_total_cents)+'</span></li>').join("");
  const actions={pending:[["accepted","Accepter"],["cancelled","Refuser"]],accepted:[["preparing","Commencer la préparation"],["cancelled","Refuser"]],preparing:[["ready","Marquer prête"],["cancelled","Annuler"]]}[o.status]||[];
  return '<article class="order-card"><div class="order-head"><div><strong>Commande #'+esc(o.id.slice(0,8).toUpperCase())+'</strong><small>'+new Date(o.created_at).toLocaleString("fr-FR")+'</small></div><span class="order-status status-'+esc(o.status)+'">'+esc(orderLabels[o.status]||o.status)+'</span></div><ul class="order-items">'+items+'</ul><div class="order-address"><strong>Adresse</strong><br>'+esc([address.recipient_name,address.street,address.postal_code,address.city].filter(Boolean).join(", ")||"Non renseignée")+'<br>'+esc(address.phone||"")+'</div>'+(o.customer_note?'<p class="order-note">Note : '+esc(o.customer_note)+'</p>':"")+'<div class="order-total"><span>Total · '+esc(o.payment_method==="card"?"Carte":"Paiement à la livraison")+'</span><strong>'+money(o.total_cents)+'</strong></div>'+(actions.length?'<div class="order-actions">'+actions.map(a=>'<button type="button" class="'+(a[0]==="cancelled"?"danger":"primary")+'" data-order="'+o.id+'" data-status="'+a[0]+'">'+a[1]+'</button>').join("")+'</div>':"")+'</article>';
 }).join("");
}
async function changeOrderStatus(orderId,status,button){
 if(!confirm(status==="cancelled"?"Refuser cette commande ?":"Confirmer cette évolution de commande ?"))return;
 button.disabled=true;button.textContent="Mise à jour…";
 const {data:{session}}=await db.auth.getSession();
 const {data,error}=await db.functions.invoke("merchant-order-action",{body:{order_id:orderId,status}});
 if(error){alert("Mise à jour impossible : "+(error.message||"Erreur serveur."));button.disabled=false;return;}
 if(data?.error){alert(data.error);button.disabled=false;return;}
 await loadOrders();
}
async function loadCategories(){const {data,error}=await db.from("categories").select("id,name").eq("is_active",true).order("sort_order");if(error)return; $("product-category").innerHTML='<option value="">Sans catégorie</option>'+data.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join("");}
async function loadProducts(){const {data,error}=await db.from("products").select("id,name,description,price_cents,photo_url,is_available,category_id,stock_quantity").eq("store_id",store.id).order("created_at",{ascending:false});if(error){$("product-list").textContent="Impossible de charger le catalogue : "+error.message;return;}$("product-count").textContent=data.length+" produit"+(data.length>1?"s":"");if(!data.length){$("product-list").innerHTML='<p class="muted">Votre catalogue est vide. Ajoutez votre premier produit ci-dessus.</p>';return;}$("product-list").innerHTML=data.map(p=>'<article class="product-row">'+(p.photo_url?'<img class="product-thumb" src="'+esc(p.photo_url)+'" alt="">':"")+'<div><strong>'+esc(p.name)+'</strong><small>'+esc(p.description||"")+' · '+(p.is_available?"Disponible":"Indisponible")+(p.stock_quantity===null||p.stock_quantity===undefined?" · Stock non suivi":" · Stock : "+p.stock_quantity)+'</small><small>'+esc(p.photo_url||"Aucune photo")+'</small></div><div><span class="product-price">'+money(p.price_cents)+'</span><div><button type="button" data-edit="'+p.id+'">Modifier</button><button type="button" data-delete="'+p.id+'">Supprimer</button></div></div></article>').join("");}
function resetForm(){$("product-form").reset();$("product-id").value="";$("product-photo").value="";$("product-available").checked=true;$("product-save").textContent="Ajouter le produit";$("product-cancel").hidden=true;}
$("merchant-login").addEventListener("submit",async e=>{e.preventDefault();$("auth-message").textContent="Connexion…";const {error}=await db.auth.signInWithPassword({email:$("merchant-email").value.trim(),password:$("merchant-password").value});if(error){$("auth-message").textContent="Connexion impossible : "+error.message;return;}await boot();});
$("merchant-logout").addEventListener("click",async()=>{await db.auth.signOut();user=null;store=null;$("merchant-dashboard").hidden=true;$("auth-panel").hidden=false;});
$("product-form").addEventListener("submit",async e=>{e.preventDefault();const name=$("product-name").value.trim(),raw=$("product-price").value,price=Math.round(Number(raw)*100);let photo=$("product-photo").value.trim();const file=$("product-image").files[0];if(!Number.isFinite(price)||price<0){$("product-message").textContent="Prix invalide.";return;}if(file){if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5242880){$("product-message").textContent="Choisis une image JPG, PNG ou WebP de 5 Mo maximum.";return;}const ext=file.type==="image/jpeg"?"jpg":file.type==="image/png"?"png":"webp",path=store.id+"/"+crypto.randomUUID()+"."+ext;$("product-message").textContent="Envoi de la photo…";const {error:uploadError}=await db.storage.from("livzoo-products").upload(path,file,{contentType:file.type,cacheControl:"3600"});if(uploadError){$("product-message").textContent="Envoi de la photo impossible : "+uploadError.message;return;}photo=db.storage.from("livzoo-products").getPublicUrl(path).data.publicUrl;}const payload={store_id:store.id,name,description:$("product-description").value.trim()||null,category_id:$("product-category").value||null,price_cents:price,photo_url:photo||null,stock_quantity:$("product-stock").value===""?null:Number($("product-stock").value),is_available:$("product-available").checked,updated_at:new Date().toISOString()};const id=$("product-id").value;const {error}=id?await db.from("products").update(payload).eq("id",id).eq("store_id",store.id):await db.from("products").insert(payload);if(error){$("product-message").textContent="Enregistrement impossible : "+error.message;return;}$("product-message").textContent="Produit enregistré.";resetForm();await loadProducts();});
$("product-list").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const {data,error}=await db.from("products").select("*").eq("id",edit.dataset.edit).eq("store_id",store.id).single();if(error){$("product-message").textContent=error.message;return;}$("product-id").value=data.id;$("product-name").value=data.name;$("product-description").value=data.description||"";$("product-category").value=data.category_id||"";$("product-price").value=(data.price_cents/100).toFixed(2);$("product-stock").value=data.stock_quantity??"";$("product-photo").value=data.photo_url||"";$("product-image").value="";$("product-available").checked=data.is_available;$("product-save").textContent="Enregistrer les modifications";$("product-cancel").hidden=false;window.scrollTo({top:0,behavior:"smooth"});}if(del){if(!confirm("Supprimer ce produit du catalogue ?"))return;const {error}=await db.from("products").delete().eq("id",del.dataset.delete).eq("store_id",store.id);if(error){$("product-message").textContent="Suppression impossible : "+error.message;return;}await loadProducts();}});
$("product-cancel").addEventListener("click",resetForm);$("product-refresh").addEventListener("click",loadProducts);$("order-refresh").addEventListener("click",loadOrders);
$("order-list").addEventListener("click",e=>{const b=e.target.closest("[data-order]");if(b)changeOrderStatus(b.dataset.order,b.dataset.status,b);});db.auth.onAuthStateChange(()=>{setTimeout(boot,0)});boot();
$("store-profile-form").addEventListener("submit",async e=>{e.preventDefault();const button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;const payload={name:$("store-edit-name").value.trim(),business_type:$("store-edit-type").value.trim()||null,description:$("store-edit-description").value.trim()||null,phone:$("store-edit-phone").value.trim()||null,email:$("store-edit-email").value.trim()||null,street:$("store-edit-street").value.trim()||null,postal_code:$("store-edit-postal").value.trim()||null,city:$("store-edit-city").value.trim()||null,opening_hours:$("store-edit-hours").value.trim()||null,updated_at:new Date().toISOString()};const {error}=await db.from("stores").update(payload).eq("id",store.id).eq("owner_id",user.id);$("store-profile-message").textContent=error?"Enregistrement impossible : "+error.message:"Informations de la boutique enregistrées.";button.disabled=false;});
