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

const localDirectory=[["Datira Café Restaurant","Restaurant • café","2 Place Raymond Forni, 90100 Delle","+33 3 84 36 09 68"],["Restaurant Viyane","Restaurant • pizzeria","15 Rue Saint-Nicolas, 90100 Delle","+33 3 84 19 09 11"],["Solo Pinsa","Restaurant • pinsa","27 Avenue du Général de Gaulle, 90100 Delle","+33 6 62 37 05 05"],["Intermarché SUPER Delle","Supermarché","37 Faubourg de Belfort, 90100 Delle","+33 3 84 56 49 90"],["Le Comptoir de Paul","Épicerie fine • traiteur","Promenade Aurélie Lopez, 90100 Delle","+33 6 45 38 49 62"],["Des Racines et des Fleurs","Fleuriste","20 Grande Rue, 90100 Delle","+33 3 84 55 06 17"],["Les Petites Gourmandises","Pâtisserie • chocolaterie","4 Grande Rue, 90100 Delle","+33 9 78 80 14 05"],["Jardin d’Eve","Boulangerie artisanale • ferme","15 Rue Jean Moulin, 90100 Delle","+33 7 68 79 41 56"],["L’Écrevisse","Restaurant","Florimont, 90100 Florimont","+33 3 84 19 42 39"],["Ferme de Saint-André • Bidaux Sylvestre","Producteur • vente à la ferme","Ferme Saint-André, 90100 Florimont","+33 3 84 29 61 73"],["Boulangerie Pâtisserie Demeusy","Boulangerie • café","Rue du Général Leclerc, 90600 Grandvillars","+33 3 84 23 58 44"],["Pâtisserie Boulangerie Tumay","Boulangerie • pâtisserie","2 Place du 18 Novembre 1944, 90600 Grandvillars","+33 3 84 23 52 27"],["Le Convivial","Restaurant","44 Rue du Général Leclerc, 90600 Grandvillars","+33 3 84 26 84 05"],["Il Trullo","Épicerie fine italienne","1 Place du 18 Novembre 1944, 90600 Grandvillars","+33 9 78 80 26 23"],["Au Crémeuhhh Comtois","Fromagerie • épicerie fine","17 Rue du Général Leclerc, 90600 Grandvillars","+33 9 87 36 15 72"],["Boucherie Roth","Boucherie • charcuterie","ZAC des Grands, 90600 Grandvillars","+33 3 84 56 57 10"],["Le Tie Break","Restaurant • traiteur","4 Rue Pierre de Coubertin, 90600 Grandvillars","+33 3 84 27 83 50"],["O’Souverain","Restaurant • restauration rapide","4 Rue du 18 Novembre, 90500 Beaucourt","+33 3 84 22 50 40"],["Le Marché des Coucous","Boucherie • fromagerie • épicerie fine","1 Place de la République, 90500 Beaucourt","+33 3 84 22 76 73"],["U Express Beaucourt","Supermarché","Rue Alfred Péchin, 90500 Beaucourt","+33 3 84 56 59 03"],["Café du Commerce chez Céline","Café • bar PMU","20 Rue Pierre Beucler, 90500 Beaucourt","+33 3 84 29 07 46"]];
const directoryGrid=document.getElementById("directory-grid");
if(directoryGrid){
 const directorySearch=document.getElementById("directory-search");
 const directoryCity=document.getElementById("directory-city");
 const directoryCount=document.getElementById("directory-count");
 const drawDirectory=()=>{
  const q=(directorySearch.value||"").trim().toLocaleLowerCase("fr");
  const city=directoryCity.value;
  const filtered=localDirectory.filter(item=>(!city||item[2].includes(city))&&(!q||item.join(" ").toLocaleLowerCase("fr").includes(q)));
  directoryGrid.innerHTML=filtered.map(item=>{
   const maps="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(item[0]+" "+item[2]);
   return '<article class="directory-card"><div class="directory-card-top"><span class="directory-icon">⌖</span><span class="directory-status">FICHE LOCALE</span></div><h3>'+escapeText(item[0])+'</h3><p class="directory-type">'+escapeText(item[1])+'</p><p class="directory-address">'+escapeText(item[2])+'</p><div class="directory-actions"><a href="tel:'+escapeText(item[3].replace(/\s/g,""))+'">Appeler</a><a href="'+maps+'" target="_blank" rel="noopener">Voir la carte ↗</a></div></article>';
  }).join("");
  directoryCount.textContent=filtered.length+" commerce(s) référencé(s) dans cet annuaire.";
  if(!filtered.length)directoryGrid.innerHTML='<p class="store-empty">Aucun commerce ne correspond à cette recherche.</p>';
 };
 directorySearch.addEventListener("input",drawDirectory);
 directoryCity.addEventListener("change",drawDirectory);
 drawDirectory();
}


document.querySelectorAll(".category").forEach(card=>card.addEventListener("click",()=>{const title=card.querySelector("b")?.textContent||"";search.value=title;filterCategories();document.getElementById("explorer").scrollIntoView({behavior:"smooth"});notify("Catégorie sélectionnée : "+title+". Les partenaires seront affichés dès leur activation.");}));
document.querySelectorAll(".mobile-nav a").forEach(link=>link.addEventListener("click",()=>{document.querySelectorAll(".mobile-nav a").forEach(item=>item.classList.remove("active"));link.classList.add("active");}));
const sections=[...document.querySelectorAll("main section[id], main#accueil")];
if("IntersectionObserver"in window){const navLinks=[...document.querySelectorAll(".mobile-nav a")];const observer=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;const id=visible.target.id||"accueil";navLinks.forEach(link=>link.classList.toggle("active",link.getAttribute("href")==="#"+id));},{rootMargin:"-25% 0px -60% 0px",threshold:[0,.2,.5]});sections.forEach(section=>observer.observe(section));}
