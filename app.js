document.getElementById("year").textContent=new Date().getFullYear();
const search=document.getElementById("search"),clear=document.getElementById("clear"),cards=[...document.querySelectorAll(".category")],empty=document.getElementById("empty"),toast=document.getElementById("toast");
function notify(message){toast.textContent=message;toast.classList.add("show");clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove("show"),3200);}
function filterCategories(){const q=search.value.trim().toLocaleLowerCase("fr");let shown=0;for(const card of cards){const match=(card.dataset.search+" "+card.innerText).toLocaleLowerCase("fr").includes(q);card.hidden=!match;if(match)shown++;}empty.hidden=shown!==0;}
search.addEventListener("input",filterCategories);
clear.addEventListener("click",()=>{search.value="";filterCategories();search.focus();});
const locate=document.getElementById("locate-me");
locate.addEventListener("click",()=>{if(!("geolocation"in navigator)){notify("La géolocalisation n'est pas disponible sur ce téléphone.");return;}locate.disabled=true;locate.textContent="Recherche…";navigator.geolocation.getCurrentPosition(pos=>{locate.disabled=false;locate.textContent="Me localiser";document.getElementById("zone-status").textContent="Position détectée. Vérification de la zone à venir.";notify("Position détectée. La couverture LIVZOO sera confirmée à l'ouverture.");},err=>{locate.disabled=false;locate.textContent="Me localiser";notify(err.code===1?"Autorise la localisation dans Chrome pour utiliser cette fonction.":"Position indisponible. Tu peux continuer avec Delle.");},{enableHighAccuracy:false,timeout:9000,maximumAge:60000});});
let installPrompt=null;const installButton=document.getElementById("install-app");
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;installButton.hidden=false;});
installButton.addEventListener("click",async()=>{if(!installPrompt){notify("Dans Chrome : menu ⋮ puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».");return;}installPrompt.prompt();const choice=await installPrompt.userChoice;installPrompt=null;installButton.hidden=true;if(choice.outcome==="accepted")notify("L'installation de LIVZOO a été lancée.");});
window.addEventListener("appinstalled",()=>{installButton.hidden=true;notify("LIVZOO est installée sur ton téléphone.");});
if("serviceWorker"in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(error=>console.warn("Service worker indisponible",error)));}
const PUBLIC_SUPABASE_URL="https://fgiblwnwmrhjvepbqedn.supabase.co";
const PUBLIC_SUPABASE_KEY="sb_publishable_3Nu27oj6WnLG1CNsBLKiUg_jv6gePt-";
const storeList=document.getElementById("store-list");
function escapeText(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
async function loadPartnerStores(){
 if(!storeList||!window.supabase){if(storeList)storeList.innerHTML='<div class="store-empty">Le catalogue est momentanément indisponible. Réessaie dans un instant.</div>';return;}
 try{
  const client=window.supabase.createClient(PUBLIC_SUPABASE_URL,PUBLIC_SUPABASE_KEY);
  const {data,error}=await client.from("stores").select("id,name,description,city,postal_code,accepts_orders").eq("status","active").order("name",{ascending:true}).limit(30);
  if(error)throw error;
  if(!data||data.length===0){storeList.innerHTML='<div class="store-empty"><strong>Le réseau de partenaires se construit.</strong><br>Aucun commerce n’a encore activé la prise de commandes. Les commerces apparaîtront ici dès leur validation. Pas de faux magasins, promis.</div>';return;}
  storeList.innerHTML=data.map(store=>'<a class="store-card" href="./store.html?id='+encodeURIComponent(store.id)+'"><h3>'+escapeText(store.name)+'</h3><p>'+escapeText(store.description||"Commerce partenaire LIVZOO.")+'</p><div class="store-city">📍 '+escapeText([store.postal_code,store.city].filter(Boolean).join(" "))+'</div><span class="store-open">Catalogue partenaire</span></a>').join("");
 }catch(error){console.warn("Catalogue partenaires:",error);storeList.innerHTML='<div class="store-empty">Impossible de charger les commerces pour le moment. Réessaie plus tard.</div>';}
}
loadPartnerStores();

async function loadCommunityCount(){
 const count=document.getElementById("community-member-count");
 const label=document.getElementById("community-member-label");
 if(!count||!window.supabase)return;
 try{
  const client=window.supabase.createClient(PUBLIC_SUPABASE_URL,PUBLIC_SUPABASE_KEY);
  const {data,error}=await client.rpc("livzoo_public_member_count");
  if(error)throw error;
  const total=Number(data);
  if(!Number.isSafeInteger(total)||total<0)throw new Error("Compteur indisponible");
  count.textContent=new Intl.NumberFormat("fr-FR").format(total);
  const originCount=document.getElementById("origin-member-count");
  const originCaption=document.getElementById("origin-member-caption");
  if(originCount)originCount.textContent=new Intl.NumberFormat("fr-FR").format(total);
  if(originCaption)originCaption.textContent=total===1?"premier membre":"premiers membres";
  label.textContent=total===1?"personne a rejoint LIVZOO": "personnes ont rejoint LIVZOO";
 }catch(error){console.warn("Compteur communauté:",error);count.textContent="";label.textContent="Une communauté locale en construction";
  const originCount=document.getElementById("origin-member-count");
  const originCaption=document.getElementById("origin-member-caption");
  if(originCount)originCount.textContent="En construction";
  if(originCaption)originCaption.textContent="Compteur momentanément indisponible";}
}
loadCommunityCount();
const shareLivzooButton=document.getElementById("share-livzoo");
if(shareLivzooButton){
 shareLivzooButton.addEventListener("click",async()=>{
  const shareData={title:"LIVZOO démarre à Delle",text:"LIVZOO démarre son aventure locale le 25 décembre 2026. Rejoins les premiers membres et aide-nous à faire grandir le commerce local !",url:window.location.origin+window.location.pathname};
  try{
   if(navigator.share){await navigator.share(shareData);}
   else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareData.text+" "+shareData.url);notify("Lien LIVZOO copié. Merci de donner de la force au projet !");}
   else{notify("Partage indisponible sur ce navigateur.");}
  }catch(error){if(error?.name!=="AbortError")notify("Le partage n’a pas pu être ouvert.");}
 });
}


const localDirectory=[["Datira Café Restaurant","Restaurant • café","2 Place Raymond Forni, 90100 Delle","+33 3 84 36 09 68"],["Restaurant Viyane","Restaurant • pizzeria","15 Rue Saint-Nicolas, 90100 Delle","+33 3 84 19 09 11"],["Solo Pinsa","Restaurant • pinsa","27 Avenue du Général de Gaulle, 90100 Delle","+33 6 62 37 05 05"],["Intermarché SUPER Delle","Supermarché","37 Faubourg de Belfort, 90100 Delle","+33 3 84 56 49 90"],["Le Comptoir de Paul","Épicerie fine • traiteur","Promenade Aurélie Lopez, 90100 Delle","+33 6 45 38 49 62"],["Des Racines et des Fleurs","Fleuriste","20 Grande Rue, 90100 Delle","+33 3 84 55 06 17"],["Les Petites Gourmandises","Pâtisserie • chocolaterie","4 Grande Rue, 90100 Delle","+33 9 78 80 14 05"],["Jardin d’Eve","Boulangerie artisanale • ferme","15 Rue Jean Moulin, 90100 Delle","+33 7 68 79 41 56"],["L’Écrevisse","Restaurant","Florimont, 90100 Florimont","+33 3 84 19 42 39"],["Ferme de Saint-André • Bidaux Sylvestre","Producteur • vente à la ferme","Ferme Saint-André, 90100 Florimont","+33 3 84 29 61 73"],["Boulangerie Pâtisserie Demeusy","Boulangerie • café","Rue du Général Leclerc, 90600 Grandvillars","+33 3 84 23 58 44"],["Pâtisserie Boulangerie Tumay","Boulangerie • pâtisserie","2 Place du 18 Novembre 1944, 90600 Grandvillars","+33 3 84 23 52 27"],["Le Convivial","Restaurant","44 Rue du Général Leclerc, 90600 Grandvillars","+33 3 84 26 84 05"],["Il Trullo","Épicerie fine italienne","1 Place du 18 Novembre 1944, 90600 Grandvillars","+33 9 78 80 26 23"],["Au Crémeuhhh Comtois","Fromagerie • épicerie fine","17 Rue du Général Leclerc, 90600 Grandvillars","+33 9 87 36 15 72"],["Boucherie Roth","Boucherie • charcuterie","ZAC des Grands, 90600 Grandvillars","+33 3 84 56 57 10"],["Le Tie Break","Restaurant • traiteur","4 Rue Pierre de Coubertin, 90600 Grandvillars","+33 3 84 27 83 50"],["O’Souverain","Restaurant • restauration rapide","4 Rue du 18 Novembre, 90500 Beaucourt","+33 3 84 22 50 40"],["Le Marché des Coucous","Boucherie • fromagerie • épicerie fine","1 Place de la République, 90500 Beaucourt","+33 3 84 22 76 73"],["U Express Beaucourt","Supermarché","Rue Alfred Péchin, 90500 Beaucourt","+33 3 84 56 59 03"],["Café du Commerce chez Céline","Café • bar PMU","20 Rue Pierre Beucler, 90500 Beaucourt","+33 3 84 29 07 46"]];

localDirectory.push(
 ["À Fleur de Pot","Fleuriste • compositions florales","3 Faubourg d’Alsace, 90100 Delle","+33 3 84 36 02 24"],
 ["D’Elle Au Naturel","Magasin bio • épicerie","Promenade Aurélie Lopez, 90100 Delle","+33 3 84 36 07 69"],
 ["A l’Attrape Rêves","Bijoux • cadeaux","Promenade Aurélie Lopez, 90100 Delle","+33 3 84 22 61 45"],
 ["Addict Coiffure Beauté","Coiffeur","6 Grande Rue, 90100 Delle",""],
 ["Ho & Go Coiffure","Coiffeur","10 Faubourg de Belfort, 90100 Delle",""],
 ["L’Essentiel Coiffure","Coiffeur","6 Rue de la Paix, 90100 Delle",""],
 ["X Barber","Barbier • coiffure","2 Grande Rue, 90100 Delle",""],
 ["Krys Delle","Opticien","Rue de la Première Armée Française, 90100 Delle","+33 3 84 56 41 99"],
 ["Optic 2000 Delle","Opticien","2B Rue Eugène Claret, 90100 Delle","+33 3 84 36 08 01"],
 ["Bricomarché Delle","Bricolage • jardin","73 Faubourg de Belfort, 90100 Delle",""],
 ["BâtiMarché","Matériaux • bricolage","56 Faubourg de Belfort, 90100 Delle",""],
 ["La Civette","Tabac • presse","8 Faubourg de Belfort, 90100 Delle",""],
 ["Boucherie Délice","Boucherie • charcuterie","24 Rue Saint-Nicolas, 90100 Delle","+33 7 58 28 92 31"],
 ["La Bouchée de Pain","Boulangerie • pâtisserie","28 Rue Saint-Nicolas, 90100 Delle","+33 3 84 36 27 18"],
 ["Boulangerie Grossot","Boulangerie • pâtisserie","3 Rue de l’Église, 90100 Delle","+33 3 84 56 58 42"],
 ["Aux Dell’Ice de William","Boulangerie • pâtisserie","23 Grande Rue, 90100 Delle","+33 3 84 36 67 27"],
 ["Marie Blachère Delle","Boulangerie • snacking","2B Rue Hubert Curien, 90100 Delle","+33 3 63 69 00 55"],
 ["Les Nouvelles Halles","Primeur • fruits et légumes","21 Grande Rue, 90100 Delle",""],
 ["Pisciculture du Moulin","Pisciculture • vente à emporter","10 Rue de la Libération, 90100 Delle","+33 3 84 56 31 54"],
 ["Delkebab","Restauration rapide • kebab","8 Grande Rue, 90100 Delle",""],
 ["Akif Pizza","Pizzeria • vente à emporter","8 Rue Saint-Nicolas, 90100 Delle","+33 9 50 16 70 85"],
 ["Üngüt Kebab","Restauration rapide • kebab","4 Rue Eugène Claret, 90100 Delle","+33 9 86 73 34 97"],
 ["Hostellerie des Remparts","Restaurant • cuisine française","1 Place Raymond Forni, 90100 Delle","+33 3 84 56 32 61"],
 ["Brasserie du Faubourg","Restaurant • brasserie","45 Faubourg de Belfort, 90100 Delle","+33 9 80 66 25 68"],
 ["Maral et David","Prêt-à-porter • accessoires","7 Avenue du Général de Gaulle, 90100 Delle","+33 3 39 02 21 97"],
 ["HB Retouches et Maroquinerie","Couture • retouches","4 Rue de la Paix, 90100 Delle","+33 7 69 67 98 13"],
 ["Imprimerie LBF","Imprimerie • personnalisation","10 Bis Faubourg de Belfort, 90100 Delle","+33 9 56 91 94 61"]
);


// Commerces complémentaires de Delle : référencement informatif, sans prétendre à un partenariat.
localDirectory.push(
 ["Lidl Delle","Supermarché • alimentation","40 Faubourg de Belfort, 90100 Delle","+33 1 88 24 70 70"],
 ["ALDI Delle","Supermarché • alimentation","60 bis Faubourg de Belfort, 90100 Delle","+33 9 77 40 40 44"],
 ["Netto Delle","Supermarché • alimentation","7 Avenue du Général de Gaulle, 90100 Delle","+33 3 84 23 67 15"],
 ["Colruyt Delle","Supermarché • alimentation","7 Avenue du Général de Gaulle, 90100 Delle",""],
 ["Pharmacie des Cariatides","Pharmacie • parapharmacie","20 Faubourg d’Alsace, 90100 Delle","+33 3 84 36 06 68"],
 ["Pharmacie Michel-Petit","Pharmacie • parapharmacie","2 Boulevard de la Liberté, 90100 Delle","+33 3 84 36 09 61"],
 ["Maxi Zoo Delle","Animalerie • alimentation animale","Rue Hubert Curien, 90100 Delle","+33 3 67 35 33 80"],
 ["Action Delle","Maison • décoration • bazar","Rue Pierre Dreyfus, 90100 Delle",""],
 ["Poulaillon Delle","Boulangerie • restauration rapide","68 Faubourg de Belfort, 90100 Delle",""],
 ["McDonald’s Delle","Restauration rapide","1 Rue du Cimetière, 90100 Delle","+33 3 84 58 23 75"],
 ["Bersier Nounette","Chaussures • accessoires","Promenade Aurélie Lopez, 90100 Delle",""],
 ["Bonneterie Bas Chemiserie","Vêtements • habillement","12 Grande Rue, 90100 Delle",""],
 ["Zakphone","Téléphonie • réparation • accessoires","1 Rue de l’Église, 90100 Delle","+33 7 61 19 25 04"],
 ["Cap Vital Santé","Matériel médical • santé","38A Faubourg de Belfort, 90100 Delle",""],
 ["Saint-Honoré","Bijoux • accessoires","2 Avenue du Général de Gaulle, 90100 Delle",""],
 ["La Civette","Tabac • presse","8 Faubourg de Belfort, 90100 Delle",""]
);
// Évite les doublons lorsque plusieurs annuaires citent le même commerce.
const seenLocalNames=new Set();
for(let i=localDirectory.length-1;i>=0;i--){const key=localDirectory[i][0].toLocaleLowerCase("fr");if(seenLocalNames.has(key))localDirectory.splice(i,1);else seenLocalNames.add(key);}


const directoryGrid=document.getElementById("directory-grid");
if(directoryGrid){
 const directorySearch=document.getElementById("directory-search");
 const directoryCity=document.getElementById("directory-city");
 const directoryCount=document.getElementById("directory-count");
 const storeAssortments=[
  {match:"Intermarché SUPER Delle",icon:"🛒",cover:"Supermarché",items:["Épicerie & boissons","Fruits et légumes","Boucherie & poissonnerie","Boulangerie / pâtisserie","Hygiène & entretien"],source:"Drive et livraison proposés par le magasin"},
  {match:"Lidl",icon:"🛍️",cover:"Courses & arrivages",items:["Fruits et légumes","Viandes & poissons","Épicerie","Surgelés","Maison & bricolage"],source:"Rayons et arrivages annoncés par l’enseigne"},
  {match:"ALDI",icon:"🛒",cover:"Courses du quotidien",items:["Fruits et légumes","Épicerie","Surgelés","Poissonnerie","Hygiène & maison"],source:"Assortiment général annoncé par ALDI"},
  {match:"U Express",icon:"🛒",cover:"Supermarché de proximité",items:["Épicerie","Frais & produits laitiers","Fruits et légumes","Boissons","Hygiène & entretien"],source:"Assortiment général U Express"},
  {match:"Marie Blachère",icon:"🥖",cover:"Boulangerie & snacking",items:["Pains & baguettes","Viennoiseries","Tartes & pâtisseries","Sandwichs & snacking","Pizzas"],source:"Gamme annoncée par l’enseigne"},
  {match:"Boulangerie",icon:"🥐",cover:"Boulangerie artisanale",items:["Pains & baguettes","Viennoiseries","Pâtisseries","Gâteaux sur commande"],source:"Familles de produits à confirmer auprès du commerçant"},
  {match:"Pâtisserie",icon:"🍰",cover:"Pâtisserie",items:["Pâtisseries individuelles","Gâteaux","Viennoiseries","Commandes spéciales"],source:"Familles de produits à confirmer auprès du commerçant"},
  {match:"Boucherie",icon:"🥩",cover:"Boucherie & charcuterie",items:["Viandes fraîches","Volaille","Charcuterie","Préparations bouchères"],source:"Familles de produits à confirmer auprès du commerçant"},
  {match:"Fromagerie",icon:"🧀",cover:"Fromagerie & épicerie fine",items:["Fromages","Produits laitiers","Spécialités régionales","Épicerie fine"],source:"Familles de produits à confirmer auprès du commerçant"},
  {match:"Primeur",icon:"🍎",cover:"Fruits & légumes",items:["Fruits de saison","Légumes frais","Paniers de saison","Produits locaux"],source:"Familles de produits à confirmer auprès du commerçant"},
  {match:"Fleuriste",icon:"💐",cover:"Fleurs & cadeaux",items:["Bouquets","Plantes","Compositions florales","Cadeaux"],source:"Familles de produits à confirmer auprès du commerçant"},
  {match:"Pizzeria",icon:"🍕",cover:"Pizzeria",items:["Pizzas","Boissons","Menus à emporter"],source:"Carte et disponibilité à confirmer"},
  {match:"Restaurant",icon:"🍽️",cover:"Restaurant",items:["Plats du jour","Menus","Desserts","Boissons"],source:"Carte et disponibilité à confirmer"},
  {match:"Épicerie",icon:"🧺",cover:"Épicerie de proximité",items:["Produits d’épicerie","Spécialités","Boissons","Produits régionaux"],source:"Gamme à confirmer auprès du commerçant"},
  {match:"Bricolage",icon:"🧰",cover:"Bricolage & jardin",items:["Outillage","Quincaillerie","Jardin","Peinture & accessoires"],source:"Rayons à confirmer auprès du magasin"}
 ];
 function assortmentFor(item){return storeAssortments.find(x=>item[1].includes(x.match)||item[0].includes(x.match))||{icon:"🏬",cover:item[1].split("•")[0].trim(),items:["Produits et articles du commerce","Commandes spéciales","Renseignements auprès du commerçant"],source:"Catalogue détaillé à confirmer"};}
 const drawDirectory=()=>{
  const q=(directorySearch.value||"").trim().toLocaleLowerCase("fr"),city=directoryCity.value;
  const filtered=localDirectory.filter(item=>(!city||item[2].includes(city))&&(!q||q.split("|").some(term=>item.join(" ").toLocaleLowerCase("fr").includes(term.trim()))));
  directoryGrid.innerHTML=filtered.map(item=>{
   const maps="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(item[0]+" "+item[2]);
   const p=assortmentFor(item);
   const request="./request.html?store="+encodeURIComponent(item[0])+"&store_address="+encodeURIComponent(item[2]);
   return '<article class="directory-card"><div class="directory-cover"><span class="directory-cover-icon">'+p.icon+'</span><span class="directory-status">COMMERCE LOCAL</span><span class="directory-cover-label">'+escapeText(p.cover)+'</span></div><div class="directory-card-content"><h3>'+escapeText(item[0])+'</h3><p class="directory-type">'+escapeText(item[1])+'</p><p class="directory-address">⌖ '+escapeText(item[2])+'</p><div class="assortment-title">À retrouver dans ce commerce</div><div class="assortment-tags">'+p.items.map(x=>'<span>'+escapeText(x)+'</span>').join("")+'</div><p class="assortment-source">'+escapeText(p.source)+' · Prix et stock confirmés avant commande.</p><div class="directory-actions"><a class="directory-order" href="'+request+'">Demander un produit ↗</a>'+(item[3]?'<a href="tel:'+escapeText(item[3].replace(/\s/g,""))+'" aria-label="Appeler le commerce">☎</a>':'')+'<a href="'+maps+'" target="_blank" rel="noopener">Carte ↗</a></div></div></article>';
  }).join("");
  directoryCount.textContent=filtered.length+" commerce(s) référencé(s) · sélectionne un commerce pour demander un produit.";
  if(!filtered.length)directoryGrid.innerHTML='<p class="store-empty">Aucun commerce ne correspond à cette recherche.</p>';
 };
 directorySearch.addEventListener("input",drawDirectory);directoryCity.addEventListener("change",drawDirectory);drawDirectory();
}



document.querySelectorAll(".category").forEach(card=>card.addEventListener("click",()=>{
 const title=card.querySelector("b")?.textContent||"";
 search.value=title;filterCategories();
 const directorySearch=document.getElementById("directory-search");
 const directoryGrid=document.getElementById("directory-grid");
 const directory=document.getElementById("annuaire-local");
 const terms={
  "Restaurants":"restaurant|pizzeria|kebab|brasserie|café|snacking",
  "Boulangeries":"boulangerie|pâtisserie|pain",
  "Épiceries":"supermarché|épicerie|alimentation|primeur|fromagerie|boucherie",
  "Mode & vêtements":"vêtement|mode|chaussure|maroquinerie|retouche",
  "Lunettes":"opticien|optique",
  "Fleurs & cadeaux":"fleuriste|fleurs|cadeaux|bijoux"
 };
 if(directorySearch){directorySearch.value=terms[title]||title;directorySearch.dispatchEvent(new Event("input",{bubbles:true}));}
 if(directory){directory.scrollIntoView({behavior:"smooth",block:"start"});notify("Commerces locaux : "+(directoryGrid?.children.length||0)+" résultat(s). Choisis un commerce puis envoie ta demande à LIVZOO.");}
}));
document.querySelectorAll(".mobile-nav a").forEach(link=>link.addEventListener("click",()=>{document.querySelectorAll(".mobile-nav a").forEach(item=>item.classList.remove("active"));link.classList.add("active");}));
const sections=[...document.querySelectorAll("main section[id], main#accueil")];
if("IntersectionObserver"in window){const navLinks=[...document.querySelectorAll(".mobile-nav a")];const observer=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;const id=visible.target.id||"accueil";navLinks.forEach(link=>link.classList.toggle("active",link.getAttribute("href")==="#"+id));},{rootMargin:"-25% 0px -60% 0px",threshold:[0,.2,.5]});sections.forEach(section=>observer.observe(section));}


/* Catalogue public de découverte : fiches produit Open Food Facts, prix magasin confirmés au devis */
const productGrid=document.getElementById("product-grid");
if(productGrid){
 const productSearch=document.getElementById("product-search");
 const productStatus=document.getElementById("catalog-status");
 const productForm=document.getElementById("product-search-form");
 const filters=[...document.querySelectorAll(".catalog-filters button")];
 const money=n=>Number.isFinite(n)?n.toLocaleString("fr-FR",{style:"currency",currency:"EUR"}):"";
 async function searchProducts(term){
  const q=(term||"").trim();
  if(!q){productStatus.textContent="Saisis un produit à rechercher.";productGrid.innerHTML="";return;}
  productStatus.textContent="Recherche de produits…";
  productGrid.innerHTML="";
  try{
   const url="https://world.openfoodfacts.org/cgi/search.pl?search_terms="+encodeURIComponent(q)+"&search_simple=1&action=process&json=1&page_size=24&fields=product_name,brands,quantity,image_front_url,code";
   const response=await fetch(url,{headers:{"Accept":"application/json"}});
   if(!response.ok)throw new Error("Service catalogue indisponible");
   const payload=await response.json();
   const products=(payload.products||[]).filter(p=>p.product_name&&p.image_front_url);
   if(!products.length){productStatus.textContent="Aucun produit avec photo trouvé. Essaie un autre terme.";return;}
   productStatus.textContent=products.length+" produits trouvés. Prix et stock à confirmer auprès du magasin.";
   productGrid.innerHTML=products.map(p=>{
    const name=escapeText(p.product_name),brand=escapeText(p.brands||""),qty=escapeText(p.quantity||""),code=escapeText(p.code||"");
    const img=escapeText(p.image_front_url);
    const store="Commerce à confirmer";
    const href="./request.html?item="+encodeURIComponent(p.product_name)+(p.brands?"&details="+encodeURIComponent(p.brands):"");
    return '<article class="product-card"><img loading="lazy" src="'+img+'" alt="'+name+'" onerror="this.style.display=\'none\'"><div class="product-card-body"><span class="product-brand">'+(brand||"Produit référencé")+'</span><h3>'+name+'</h3><p>'+qty+'</p><div class="product-price">Prix magasin à confirmer</div><small class="product-store">'+store+(code?" · EAN "+code:"")+'</small><a class="product-ask" href="'+href+'">Demander ce produit ↗</a></div></article>';
   }).join("");
  }catch(error){productStatus.textContent="Le catalogue public ne répond pas pour le moment. Tu peux toujours faire une demande d’achat.";productGrid.innerHTML='<a class="catalog-fallback" href="./request.html">Faire une demande d’achat ↗</a>';}
 }
 productForm.addEventListener("submit",e=>{e.preventDefault();filters.forEach(b=>b.classList.remove("active"));searchProducts(productSearch.value);});
 filters.forEach(button=>button.addEventListener("click",()=>{filters.forEach(b=>b.classList.toggle("active",b===button));productSearch.value=button.dataset.term;searchProducts(button.dataset.term);}));
 searchProducts("pâtes");
}

// LIVZOO courier workspace: keep the entry visible in the home hamburger menu.
(function ensureCourierMenuEntry(){
 const install=()=>{
  const menu=document.getElementById("top-menu");
  if(!menu)return;
  let link=document.getElementById("courier-menu-link");
  if(!link){link=document.createElement("a");link.id="courier-menu-link";link.href="./courier.html";link.className="account";link.textContent="🛵 Espace livreur · Livraisons disponibles";}
  link.style.cssText="display:flex!important;visibility:visible!important;opacity:1!important;width:100%;min-height:48px;align-items:center;padding:12px 14px;border:1px solid #b8f36b66;border-radius:12px;background:#b8f36b12;color:#c8f58d;font-weight:800;text-decoration:none";
  let section=document.getElementById("courier-space-block");
  if(!section){section=document.createElement("div");section.id="courier-space-block";section.style.cssText="display:block!important;width:100%;margin-top:8px;padding-top:10px;border-top:1px solid #ffffff24";}
  section.innerHTML='<div style="padding:5px 8px;color:#8fded9;font-size:10px;font-weight:900;letter-spacing:1.6px">MES ESPACES</div>';
  section.appendChild(link);
  const admin=menu.querySelector('a[href="./admin.html"]');
  if(admin)menu.insertBefore(section,admin);else menu.appendChild(section);
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});else install();
})();
