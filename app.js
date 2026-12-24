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
  const {data,error}=await client.from("stores").select("id,name,description,city,postal_code,accepts_orders").eq("status","active").eq("accepts_orders",true).order("name",{ascending:true}).limit(30);
  if(error)throw error;
  if(!data||data.length===0){storeList.innerHTML='<div class="store-empty"><strong>Le réseau de partenaires se construit.</strong><br>Aucun commerce n’a encore activé la prise de commandes. Les commerces apparaîtront ici dès leur validation. Pas de faux magasins, promis.</div>';return;}
  storeList.innerHTML=data.map(store=>'<a class="store-card" href="./store.html?id='+encodeURIComponent(store.id)+'"><h3>'+escapeText(store.name)+'</h3><p>'+escapeText(store.description||"Commerce partenaire LIVZOO.")+'</p><div class="store-city">📍 '+escapeText([store.postal_code,store.city].filter(Boolean).join(" "))+'</div><span class="store-open">Prise de commandes activée</span></article>').join("");
 }catch(error){console.warn("Catalogue partenaires:",error);storeList.innerHTML='<div class="store-empty">Impossible de charger les commerces pour le moment. Réessaie plus tard.</div>';}
}
loadPartnerStores();

document.querySelectorAll(".category").forEach(card=>card.addEventListener("click",()=>{const title=card.querySelector("b")?.textContent||"";search.value=title;filterCategories();document.getElementById("explorer").scrollIntoView({behavior:"smooth"});notify("Catégorie sélectionnée : "+title+". Les partenaires seront affichés dès leur activation.");}));
document.querySelectorAll(".mobile-nav a").forEach(link=>link.addEventListener("click",()=>{document.querySelectorAll(".mobile-nav a").forEach(item=>item.classList.remove("active"));link.classList.add("active");}));
const sections=[...document.querySelectorAll("main section[id], main#accueil")];
if("IntersectionObserver"in window){const navLinks=[...document.querySelectorAll(".mobile-nav a")];const observer=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;const id=visible.target.id||"accueil";navLinks.forEach(link=>link.classList.toggle("active",link.getAttribute("href")==="#"+id));},{rootMargin:"-25% 0px -60% 0px",threshold:[0,.2,.5]});sections.forEach(section=>observer.observe(section));}
